import {
  type AlternateLeg,
  type EtopsPlan,
  type EtopsPoint,
  EtopsPointKind,
  type FlightFuelPlan,
  type PlannedRouteFix,
} from "~/features/route/model/route.model";
import type { FixInsight } from "~/features/route/model/routeInsights.model";
import type { Coordinates } from "~/shared/models/coordinates";

const TOP_OF_CLIMB = "TOC";
const TOP_OF_DESCENT = "TOD";
const SECONDS_PER_HOUR = 3600;
const MIN_TREND_SECONDS = 15 * 60;
const CHECK_LONGITUDE_STEP = 10;
const LONGITUDE_TOLERANCE = 0.01;

export enum FlightPhase {
  Climb = "climb",
  Cruise = "cruise",
  Descent = "descent",
}

export type PhaseFuel = {
  phase: FlightPhase;
  end: PlannedRouteFix;
  elapsedSeconds: number;
  burnKg: number | null;
};

export type FuelOnBoard = {
  plannedOnBoard: number | null;
  minimumOnBoard: number | null;
};

export type SectorBoundary = FuelOnBoard & {
  elapsedSeconds: number;
  fix: PlannedRouteFix | null;
  position: Coordinates | null;
};

export type EtpFuel = FuelOnBoard & {
  point: EtopsPoint;
  criticalFuel: number | null;
  marginKg: number | null;
};

export type EtpSector = {
  entry: SectorBoundary;
  exit: SectorBoundary;
  elapsedSeconds: number;
  burnKg: number | null;
  distanceNm: number | null;
  equalTimePoints: EtpFuel[];
};

export type ProfilePoint = {
  ident: string;
  elapsedSeconds: number;
  plannedOnBoard: number;
  minimumOnBoard: number | null;
  reportedOnBoard: number | null;
};

export type ReportedDifference = {
  fix: PlannedRouteFix;
  reportedOnBoard: number;
  differenceKg: number;
};

export type FuelCheck = {
  latest: ReportedDifference;
  reports: ReportedDifference[];
  trendKgPerHour: number | null;
  destination: PlannedRouteFix;
  projectedLandingKg: number | null;
  requiredAtDestinationKg: number | null;
  marginKg: number | null;
};

function usedBetween(start: PlannedRouteFix, end: PlannedRouteFix): number | null {
  const startUsed = start.fuel.used ?? (start.elapsedSeconds === 0 ? 0 : null);

  return end.fuel.used === null || startUsed === null ? null : end.fuel.used - startUsed;
}

export function phaseFuel(fixes: PlannedRouteFix[]): PhaseFuel[] {
  const first = fixes.at(0);
  const last = fixes.at(-1);
  const topOfClimb = fixes.find((fix) => fix.ident === TOP_OF_CLIMB);
  const topOfDescent = fixes.find((fix) => fix.ident === TOP_OF_DESCENT);

  if (first === undefined || last === undefined || topOfClimb === undefined || topOfDescent === undefined) {
    return [];
  }

  const legs: [FlightPhase, PlannedRouteFix, PlannedRouteFix][] = [
    [FlightPhase.Climb, first, topOfClimb],
    [FlightPhase.Cruise, topOfClimb, topOfDescent],
    [FlightPhase.Descent, topOfDescent, last],
  ];

  return legs.map(([phase, start, end]) => ({
    phase,
    end,
    elapsedSeconds: end.elapsedSeconds - start.elapsedSeconds,
    burnKg: usedBetween(start, end),
  }));
}

type FuelSample = {
  at: number;
  value: number;
};

function interpolate(samples: FuelSample[], at: number): number | null {
  const after = samples.findIndex((sample) => sample.at >= at);

  if (after === -1) {
    return null;
  }

  const next = samples[after];

  if (next.at === at || after === 0) {
    return next.at === at ? next.value : null;
  }

  const previous = samples[after - 1];
  const share = (at - previous.at) / (next.at - previous.at);

  return previous.value + (next.value - previous.value) * share;
}

function samplesOf(fixes: PlannedRouteFix[], read: (fix: PlannedRouteFix) => number | null) {
  return fixes.flatMap((fix) => {
    const value = read(fix);

    return value === null ? [] : [{ at: fix.elapsedSeconds, value }];
  });
}

export function fuelAt(fixes: PlannedRouteFix[], elapsedSeconds: number): FuelOnBoard {
  return {
    plannedOnBoard: interpolate(
      samplesOf(fixes, (fix) => fix.fuel.plannedOnBoard),
      elapsedSeconds,
    ),
    minimumOnBoard: interpolate(
      samplesOf(fixes, (fix) => fix.fuel.minimumOnBoard),
      elapsedSeconds,
    ),
  };
}

function distanceAt(insights: FixInsight[], elapsedSeconds: number): number | null {
  const samples = insights.flatMap((insight) =>
    insight.cumulativeDistanceNm === null
      ? []
      : [{ at: insight.fix.elapsedSeconds, value: insight.cumulativeDistanceNm }],
  );

  return interpolate(samples, elapsedSeconds);
}

function pointBoundary(point: EtopsPoint, fixes: PlannedRouteFix[]): SectorBoundary {
  const navlog = fuelAt(fixes, point.elapsedSeconds);

  return {
    elapsedSeconds: point.elapsedSeconds,
    fix: null,
    position: point.position,
    plannedOnBoard: point.fuel?.estimatedOnBoard ?? navlog.plannedOnBoard,
    minimumOnBoard: point.fuel?.minimumOnBoard ?? navlog.minimumOnBoard,
  };
}

function fixBoundary(fix: PlannedRouteFix): SectorBoundary {
  return {
    elapsedSeconds: fix.elapsedSeconds,
    fix,
    position: null,
    plannedOnBoard: fix.fuel.plannedOnBoard,
    minimumOnBoard: fix.fuel.minimumOnBoard,
  };
}

type Timed = {
  elapsedSeconds: number;
};

function byElapsed(a: Timed, b: Timed): number {
  return a.elapsedSeconds - b.elapsedSeconds;
}

function sectorBounds(
  etops: EtopsPlan | null,
  fixes: PlannedRouteFix[],
  oceanic: PlannedRouteFix[],
): [SectorBoundary, SectorBoundary] | null {
  const points = [...(etops?.points ?? [])].sort(byElapsed);
  const entry = points.find((point) => point.kind === EtopsPointKind.Entry);
  const exit = points.findLast((point) => point.kind === EtopsPointKind.Exit);

  if (entry !== undefined && exit !== undefined && exit.elapsedSeconds > entry.elapsedSeconds) {
    return [pointBoundary(entry, fixes), pointBoundary(exit, fixes)];
  }

  const first = oceanic.at(0);
  const last = oceanic.at(-1);

  return first === undefined || last === undefined || first.ordinal === last.ordinal
    ? null
    : [fixBoundary(first), fixBoundary(last)];
}

function equalTimePointFuel(point: EtopsPoint, fixes: PlannedRouteFix[]): EtpFuel {
  const navlog = fuelAt(fixes, point.elapsedSeconds);
  const plannedOnBoard = point.fuel?.estimatedOnBoard ?? navlog.plannedOnBoard;
  const criticalFuel = point.fuel?.critical ?? null;

  return {
    point,
    plannedOnBoard,
    minimumOnBoard: point.fuel?.minimumOnBoard ?? navlog.minimumOnBoard,
    criticalFuel,
    marginKg: plannedOnBoard === null || criticalFuel === null ? null : plannedOnBoard - criticalFuel,
  };
}

export function etpSector(
  etops: EtopsPlan | null,
  fixes: PlannedRouteFix[],
  insights: FixInsight[],
  oceanic: PlannedRouteFix[],
): EtpSector | null {
  const bounds = sectorBounds(etops, fixes, oceanic);

  if (bounds === null) {
    return null;
  }

  const [entry, exit] = bounds;
  const entryDistance = distanceAt(insights, entry.elapsedSeconds);
  const exitDistance = distanceAt(insights, exit.elapsedSeconds);

  return {
    entry,
    exit,
    elapsedSeconds: exit.elapsedSeconds - entry.elapsedSeconds,
    burnKg:
      entry.plannedOnBoard === null || exit.plannedOnBoard === null ? null : entry.plannedOnBoard - exit.plannedOnBoard,
    distanceNm: entryDistance === null || exitDistance === null ? null : exitDistance - entryDistance,
    equalTimePoints: [...(etops?.points ?? [])]
      .filter((point) => point.kind === EtopsPointKind.EqualTime)
      .sort(byElapsed)
      .map((point) => equalTimePointFuel(point, fixes)),
  };
}

export function fuelProfile(fixes: PlannedRouteFix[]): ProfilePoint[] {
  const planned = fixes.filter((fix) => fix.fuel.plannedOnBoard !== null);
  const first = planned.at(0);
  const points: ProfilePoint[] = planned.map((fix) => ({
    ident: fix.ident,
    elapsedSeconds: fix.elapsedSeconds,
    plannedOnBoard: fix.fuel.plannedOnBoard as number,
    minimumOnBoard: fix.fuel.minimumOnBoard,
    reportedOnBoard: fix.fuelReport?.actualOnBoard ?? null,
  }));
  const departure = fixes.at(0);

  if (first === undefined || departure === undefined || first.elapsedSeconds === 0 || first.fuel.used === null) {
    return points;
  }

  return [
    {
      ident: departure.ident,
      elapsedSeconds: 0,
      plannedOnBoard: (first.fuel.plannedOnBoard as number) + first.fuel.used,
      minimumOnBoard: first.fuel.minimumOnBoard === null ? null : first.fuel.minimumOnBoard + first.fuel.used,
      reportedOnBoard: null,
    },
    ...points,
  ];
}

function reportedDifferences(fixes: PlannedRouteFix[]): ReportedDifference[] {
  return fixes.flatMap((fix) => {
    const reported = fix.fuelReport?.actualOnBoard ?? null;
    const planned = fix.fuel.plannedOnBoard;

    return reported === null || planned === null
      ? []
      : [{ fix, reportedOnBoard: reported, differenceKg: reported - planned }];
  });
}

export function fuelCheck(fixes: PlannedRouteFix[]): FuelCheck | null {
  const reports = reportedDifferences(fixes);
  const first = reports.at(0);
  const latest = reports.at(-1);
  const destination = fixes.findLast((fix) => fix.fuel.plannedOnBoard !== null);

  if (first === undefined || latest === undefined || destination === undefined) {
    return null;
  }

  const span = latest.fix.elapsedSeconds - first.fix.elapsedSeconds;
  const trendKgPerHour =
    span >= MIN_TREND_SECONDS ? ((latest.differenceKg - first.differenceKg) / span) * SECONDS_PER_HOUR : null;
  const remainingHours = Math.max(0, destination.elapsedSeconds - latest.fix.elapsedSeconds) / SECONDS_PER_HOUR;
  const projectedLandingKg =
    (destination.fuel.plannedOnBoard as number) + latest.differenceKg + (trendKgPerHour ?? 0) * remainingHours;
  const requiredAtDestinationKg = destination.fuel.minimumOnBoard;

  return {
    latest,
    reports,
    trendKgPerHour,
    destination,
    projectedLandingKg,
    requiredAtDestinationKg,
    marginKg: requiredAtDestinationKg === null ? null : projectedLandingKg - requiredAtDestinationKg,
  };
}

function onWholeTenDegrees(fix: PlannedRouteFix): boolean {
  const step = fix.longitude / CHECK_LONGITUDE_STEP;

  return Math.abs(step - Math.round(step)) * CHECK_LONGITUDE_STEP < LONGITUDE_TOLERANCE;
}

export function nextOceanicCheck(oceanic: PlannedRouteFix[], afterElapsedSeconds: number): PlannedRouteFix | null {
  return (
    oceanic.find(
      (fix) => fix.elapsedSeconds > afterElapsedSeconds && fix.fuelReport === null && onWholeTenDegrees(fix),
    ) ?? null
  );
}

export function plannedAlternate(plan: FlightFuelPlan | null | undefined): AlternateLeg | null {
  const [first] = [...(plan?.alternates ?? [])].sort((a, b) => a.ordinal - b.ordinal);

  return first ?? null;
}
