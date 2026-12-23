import { FEET_PER_METRE, METRES_PER_NM } from "~/features/debrief/model/calculation/debrief.calculation";
import { domainOf, evenDomain, ticksWithin } from "~/features/debrief/model/calculation/plot.calculation";
import { headingDifference } from "~/features/debrief/model/calculation/runwayFrame.calculation";
import type { LandingDebrief, RunwayFrame, TakeoffDebrief, TracePoint } from "~/features/debrief/model/debrief.model";
import {
  formatAngle,
  formatFeet,
  formatG,
  formatKnots,
  formatOffset,
  formatSinkRate,
} from "~/features/debrief/model/mapper/debriefFigures.mapper";
import {
  type PlotBand,
  type PlotDomain,
  type PlotGuide,
  type PlotKeyEntry,
  type PlotRow,
  type PlotTick,
  PlotTone,
} from "~/features/debrief/model/plot.model";
import { toRadians } from "~/shared/lib/greatCircle";

const PATH_DEGREES = 3;
const DOT_DEGREES = 0.35;
const THRESHOLD_CROSSING_FT = 50;
const LOCALISER_DEGREES = 2.5;
const LOCALISER_HALF_WIDTH_M = 107;
const TURNED_AWAY_DEGREES = 30;
const NARROWEST_M = 20;
const WIDEST_M = 600;
const WHOLE_APPROACH_NM = 15;
const LEAST_APPROACH_NM = 2;
const BEYOND_TOUCHDOWN_SHARE = 0.05;

const APPROACH_KEYS: PlotKeyEntry[] = [
  { label: "3° path", isBand: false },
  { label: "One dot", isBand: true },
];
const LOCALISER_KEYS: PlotKeyEntry[] = [{ label: "Localiser", isBand: false }];

export function distanceToThreshold({ along }: TracePoint): number {
  return -along / METRES_PER_NM;
}

export function distanceFlown({ flown }: TracePoint): number {
  return flown / METRES_PER_NM;
}

function pathHeight(nauticalMiles: number, degrees: number): number {
  return THRESHOLD_CROSSING_FT + nauticalMiles * METRES_PER_NM * FEET_PER_METRE * Math.tan(toRadians(degrees));
}

export function approachReach({ trace }: LandingDebrief): number {
  return Math.min(WHOLE_APPROACH_NM, Math.max(LEAST_APPROACH_NM, distanceToThreshold(trace[0])));
}

export function approachDomain(landing: LandingDebrief): PlotDomain {
  const reach = approachReach(landing);

  return [reach, Math.min(0, distanceToThreshold(landing.key)) - reach * BEYOND_TOUCHDOWN_SHARE];
}

export function approachPoints({ trace, key }: LandingDebrief): TracePoint[] {
  return trace.filter(({ at }) => at <= key.at);
}

function approachPath(reach: number): PlotGuide {
  return {
    key: "path",
    isBold: true,
    points: [
      [reach, pathHeight(reach, PATH_DEGREES)],
      [0, THRESHOLD_CROSSING_FT],
    ],
  };
}

function oneDotBand(reach: number): PlotBand {
  return {
    upper: [
      [reach, pathHeight(reach, PATH_DEGREES + DOT_DEGREES)],
      [0, THRESHOLD_CROSSING_FT],
    ],
    lower: [
      [reach, pathHeight(reach, PATH_DEGREES - DOT_DEGREES)],
      [0, THRESHOLD_CROSSING_FT],
    ],
  };
}

function localiserGuides(reach: number): PlotGuide[] {
  const far = LOCALISER_HALF_WIDTH_M + reach * METRES_PER_NM * Math.tan(toRadians(LOCALISER_DEGREES));

  return [-1, 1].map((side) => ({
    key: `localiser-${side}`,
    isBold: false,
    points: [
      [reach, side * far],
      [0, side * LOCALISER_HALF_WIDTH_M],
    ],
  }));
}

function heightRow(points: TracePoint[], height: number): PlotRow {
  const domain = domainOf(points, (point) => point.height, [0, 100]);

  return {
    key: "height",
    label: "Height",
    tone: PlotTone.Vertical,
    fillsFrom: 0,
    height,
    domain,
    ticks: ticksWithin(domain, 4, (value) => value.toLocaleString("en-US")),
    read: (point) => point.height,
    format: (point) => formatFeet(point.height),
  };
}

function groundSpeedRow(points: TracePoint[]): PlotRow {
  const domain = domainOf(points, ({ moment }) => moment.groundSpeed, [0, 100]);

  return {
    key: "ground-speed",
    label: "Ground speed",
    tone: PlotTone.Speed,
    fillsFrom: 0,
    height: 44,
    domain,
    ticks: ticksWithin(domain, 3),
    read: ({ moment }) => moment.groundSpeed,
    format: ({ moment }) => formatKnots(moment.groundSpeed),
  };
}

function centrelineRow(points: TracePoint[], read: (point: TracePoint) => number | null, guides: PlotGuide[]): PlotRow {
  const domain = evenDomain(points, read, NARROWEST_M, WIDEST_M);

  return {
    key: "centreline",
    label: "Centreline",
    tone: PlotTone.Sideways,
    fillsFrom: 0,
    height: 58,
    domain,
    ticks: ticksWithin(domain, 4, (value) => (value === 0 ? "0" : `${Math.abs(value)} ${value < 0 ? "L" : "R"}`)),
    read,
    format: (point) => (read(point) === null ? "Turned away" : formatOffset(point.right)),
    guides,
  };
}

function hasSpeed(points: TracePoint[]): boolean {
  return points.some(({ moment }) => moment.groundSpeed !== null);
}

export function approachRows(landing: LandingDebrief, points: TracePoint[]): PlotRow[] {
  const reach = approachReach(landing);
  const hasRunway = landing.frame.runway !== null;

  return [
    {
      ...heightRow(points, 124),
      guides: hasRunway ? [approachPath(reach)] : [],
      band: hasRunway ? oneDotBand(reach) : undefined,
      keys: hasRunway ? APPROACH_KEYS : [],
    },
    ...(hasSpeed(approachPoints(landing)) ? [{ ...groundSpeedRow(points), isSpare: true }] : []),
    ...(hasRunway
      ? [{ ...centrelineRow(points, ({ right }) => right, localiserGuides(reach)), keys: LOCALISER_KEYS }]
      : []),
  ];
}

function firstTurnAway(points: TracePoint[], { bearing }: RunwayFrame): number {
  return (
    points.find(
      ({ moment }) =>
        moment.heading !== null && Math.abs(headingDifference(bearing, moment.heading)) > TURNED_AWAY_DEGREES,
    )?.at ?? Number.POSITIVE_INFINITY
  );
}

export function climbRows({ trace, frame }: TakeoffDebrief, points: TracePoint[]): PlotRow[] {
  const turnedAt = firstTurnAway(trace, frame);

  return [
    heightRow(points, 124),
    ...(hasSpeed(trace) ? [{ ...groundSpeedRow(points), isSpare: true }] : []),
    ...(frame.runway === null ? [] : [centrelineRow(points, ({ at, right }) => (at < turnedAt ? right : null), [])]),
  ];
}

function recordedRows(points: TracePoint[], rows: PlotRow[]): PlotRow[] {
  return rows.filter(({ read }) => points.some((point) => read(point) !== null));
}

function pitchRow(points: TracePoint[]): PlotRow {
  const domain = domainOf(points, ({ moment }) => moment.pitch, [-2, 6]);

  return {
    key: "pitch",
    label: "Pitch",
    tone: PlotTone.Attitude,
    fillsFrom: 0,
    height: 58,
    domain,
    ticks: ticksWithin(domain, 3, (value) => `${value}°`),
    read: ({ moment }) => moment.pitch,
    format: ({ moment }) => formatAngle(moment.pitch),
  };
}

function loadRow(points: TracePoint[]): PlotRow {
  const domain = domainOf(points, ({ moment }) => moment.gForce, [0.8, 1.3], 0.04);

  return {
    key: "g",
    label: "G",
    tone: PlotTone.Load,
    fillsFrom: 1,
    height: 58,
    domain,
    ticks: ticksWithin(domain, 3, (value) => value.toFixed(1)),
    read: ({ moment }) => moment.gForce,
    format: ({ moment }) => formatG(moment.gForce),
  };
}

export function flareRows({ closeUp, key, sinkRate: touchdownSink }: LandingDebrief, points: TracePoint[]): PlotRow[] {
  const domain = domainOf(points, ({ sinkRate }) => sinkRate, [0, 800]);

  return recordedRows(closeUp, [
    {
      key: "sink-rate",
      label: "Sink rate",
      tone: PlotTone.Vertical,
      fillsFrom: 0,
      height: 84,
      domain,
      ticks: ticksWithin(domain, 3),
      read: ({ sinkRate }) => sinkRate,
      format: (point) => {
        if (point === key) {
          return formatSinkRate(touchdownSink);
        }

        return point.moment.onGround ? "On the ground" : formatSinkRate(point.sinkRate);
      },
    },
    pitchRow(points),
    { ...loadRow(points), isSpare: true },
  ]);
}

export function rotationRows({ closeUp }: TakeoffDebrief, points: TracePoint[]): PlotRow[] {
  return recordedRows(closeUp, [heightRow(points, 84), pitchRow(points), { ...loadRow(points), isSpare: true }]);
}

export function secondsFrom(at: number): (point: TracePoint) => number {
  return (point) => (point.at - at) / 1000;
}

export function secondsDomain(points: TracePoint[], at: number): PlotDomain {
  return [(points[0].at - at) / 1000, (points[points.length - 1].at - at) / 1000];
}

export function secondsTicks(domain: PlotDomain): PlotTick[] {
  return ticksWithin(domain, 6, (value) => (value > 0 ? `+${value}` : String(value).replace("-", "−")));
}

export function nauticalTicks(domain: PlotDomain): PlotTick[] {
  return ticksWithin(domain, 8, (value) => String(value).replace("-", "−"));
}
