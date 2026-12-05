import type { PlannedRouteFix } from "~/features/route/model/route.model";
import type { FixInsight } from "~/features/route/model/routeInsights.model";

const TOP_OF_CLIMB = "TOC";
const TOP_OF_DESCENT = "TOD";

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

export type CrossingFuel = {
  entry: PlannedRouteFix;
  exit: PlannedRouteFix;
  elapsedSeconds: number;
  burnKg: number | null;
  distanceNm: number | null;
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

export function crossingFuel(insights: FixInsight[], oceanic: PlannedRouteFix[]): CrossingFuel | null {
  const entry = oceanic.at(0);
  const exit = oceanic.at(-1);

  if (entry === undefined || exit === undefined || entry.ordinal === exit.ordinal) {
    return null;
  }

  const distanceAt = (fix: PlannedRouteFix) =>
    insights.find((insight) => insight.fix.ordinal === fix.ordinal)?.cumulativeDistanceNm ?? null;
  const entryDistance = distanceAt(entry);
  const exitDistance = distanceAt(exit);

  return {
    entry,
    exit,
    elapsedSeconds: exit.elapsedSeconds - entry.elapsedSeconds,
    burnKg: usedBetween(entry, exit),
    distanceNm: entryDistance === null || exitDistance === null ? null : exitDistance - entryDistance,
  };
}
