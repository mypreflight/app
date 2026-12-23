import {
  coveringPavement,
  headingDifference,
  matchRunwayFrame,
  placeInFrame,
} from "~/features/debrief/model/calculation/runwayFrame.calculation";
import {
  type Climb,
  type ConfigurationChange,
  ConfigurationKind,
  DebriefPart,
  type FlareRow,
  type FlightDebrief,
  type LandingDebrief,
  type ProfileRecording,
  type RecordedMoment,
  type RunwayFrame,
  type SimulationCaveat,
  type TakeoffDebrief,
  type TracePoint,
} from "~/features/debrief/model/debrief.model";
import type { Runway } from "~/features/runway/model/runway.model";
import { distanceInMetres } from "~/shared/lib/greatCircle";

export const METRES_PER_NM = 1852;
export const FEET_PER_METRE = 3.28084;

const AWAY_FROM_RUNWAY_FT = 200;
const SINK_WINDOWS_MS = [500, 1500, 3000];
const SINK_SAMPLES = 3;
const MINUTE_MS = 60_000;
const FARTHEST_M = 15 * METRES_PER_NM;
const FINAL_HEADING_DEGREES = 45;
const LARGEST_GAP_MS = 60_000;
const ALIGNED_DEGREES = 10;
const STANDING_KT = 5;
const TOUCHDOWN_MATCH_MS = 3000;
const PEAK_BEFORE_MS = 300;
const PEAK_AFTER_LANDING_MS = 2000;
const PEAK_AFTER_LIFTOFF_MS = 10_000;
const BOUNCE_MS = 300;
const LASTING_SAMPLES = 3;
const FLARE_HEIGHTS = [50, 40, 30, 20, 10];
const FLARE_SEARCH_MS = 60_000;
const SPEED_MARKS_KT = [100, 80, 60, 40];
const CLIMB_FROM_FT = 35;
const CLIMB_TO_FT = 1500;
const CAVEAT_MS = 60_000;
const LANDING_WINDOW_MS = { before: 20_000, after: 10_000 };
const TAKEOFF_WINDOW_MS = { before: 12_000, after: 18_000 };

type Run = {
  onGround: boolean;
  from: number;
  to: number;
};

function groundRuns(moments: RecordedMoment[]): Run[] {
  const runs: Run[] = [];

  moments.forEach(({ onGround }, index) => {
    const last = runs.at(-1);

    if (last !== undefined && last.onGround === onGround) {
      last.to = index;
    } else {
      runs.push({ onGround, from: index, to: index });
    }
  });

  return runs;
}

function isAwayFromRunway(moments: RecordedMoment[], { onGround, from, to }: Run): boolean {
  if (onGround) {
    return false;
  }

  const beside = [moments[from - 1], moments[to + 1]].flatMap((moment) =>
    moment === undefined ? [] : [moment.altitude],
  );
  const ground = beside.length === 0 ? moments[from].altitude : Math.max(...beside);

  return moments.slice(from, to + 1).some(({ altitude }) => altitude - ground >= AWAY_FROM_RUNWAY_FT);
}

function slope(moments: RecordedMoment[]): number | null {
  const count = moments.length;
  const meanAt = moments.reduce((sum, { at }) => sum + at / count, 0);
  const meanAltitude = moments.reduce((sum, { altitude }) => sum + altitude / count, 0);
  const spread = moments.reduce((sum, { at }) => sum + (at - meanAt) ** 2, 0);

  if (count < SINK_SAMPLES || spread === 0) {
    return null;
  }

  return moments.reduce((sum, { at, altitude }) => sum + (at - meanAt) * (altitude - meanAltitude), 0) / spread;
}

function sinkRateAt(airborne: RecordedMoment[], index: number): number | null {
  const { at } = airborne[index];

  for (const window of SINK_WINDOWS_MS) {
    let from = index;
    let to = index;

    while (from > 0 && at - airborne[from - 1].at <= window) from -= 1;
    while (to < airborne.length - 1 && airborne[to + 1].at - at <= window) to += 1;

    const perMillisecond = slope(airborne.slice(from, to + 1));

    if (perMillisecond !== null) {
      return -perMillisecond * MINUTE_MS;
    }
  }

  return null;
}

function traceOf(moments: RecordedMoment[], frame: RunwayFrame, groundAltitude: number): TracePoint[] {
  const airborne = moments.filter(({ onGround }) => !onGround);
  let flown = 0;
  let airborneIndex = 0;

  return moments.map((moment, index) => {
    if (index > 0) {
      flown += distanceInMetres(moments[index - 1], moment);
    }

    return {
      moment,
      at: moment.at,
      ...placeInFrame(frame, moment),
      height: moment.onGround ? 0 : Math.max(0, moment.altitude - groundAltitude),
      flown,
      sinkRate: moment.onGround ? null : sinkRateAt(airborne, airborneIndex++),
    };
  });
}

function lasting<Value>(moments: RecordedMoment[], read: (moment: RecordedMoment) => Value | null): [number, Value][] {
  const changes: [number, Value][] = [];
  let current: Value | null = null;

  moments.forEach((moment, index) => {
    const value = read(moment);
    const holds = moments.slice(index, index + LASTING_SAMPLES).every((next) => read(next) === value);

    if (value === null || value === current || !holds) {
      return;
    }

    if (current !== null) {
      changes.push([moment.at, value]);
    }

    current = value;
  });

  return changes;
}

function configurationChanges(moments: RecordedMoment[]): ConfigurationChange[] {
  const gear = lasting(moments, ({ gearDown }) => gearDown).map(([at, down]) => ({
    at,
    kind: ConfigurationKind.Gear,
    label: down ? "Gear down" : "Gear up",
  }));
  const flaps = lasting(moments, ({ flapsHandle }) => flapsHandle).map(([at, position]) => ({
    at,
    kind: ConfigurationKind.Flaps,
    label: position === 0 ? "Flaps up" : `Flaps ${position}`,
  }));

  return [...gear, ...flaps].sort((a, b) => a.at - b.at);
}

function simulationCaveat(moments: RecordedMoment[], around: number): SimulationCaveat | null {
  const near = moments.filter(({ at }) => Math.abs(at - around) <= CAVEAT_MS);
  const rates = near.flatMap(({ simulationRate }) =>
    simulationRate === null || simulationRate === 1 ? [] : [simulationRate],
  );
  const slewed = near.some(({ slewActive }) => slewActive === true);

  return rates.length === 0 && !slewed ? null : { highestRate: rates.length === 0 ? null : Math.max(...rates), slewed };
}

function between(trace: TracePoint[], from: number, to: number): TracePoint[] {
  return trace.filter(({ at }) => at >= from && at <= to);
}

function highestG(points: TracePoint[]): TracePoint | null {
  return points.reduce<TracePoint | null>((peak, point) => {
    if (point.moment.gForce === null) {
      return peak;
    }

    return peak === null || point.moment.gForce > (peak.moment.gForce ?? 0) ? point : peak;
  }, null);
}

function sinceLastGap(moments: RecordedMoment[], index: number): number {
  let from = index;

  while (from > 0 && moments[from].at - moments[from - 1].at <= LARGEST_GAP_MS) {
    from -= 1;
  }

  return from;
}

function untilNextGap(moments: RecordedMoment[], index: number): number {
  let to = index;

  while (to < moments.length - 1 && moments[to + 1].at - moments[to].at <= LARGEST_GAP_MS) {
    to += 1;
  }

  return to;
}

function isAligned({ bearing }: RunwayFrame, { heading }: RecordedMoment, within: number): boolean {
  return heading === null || Math.abs(headingDifference(bearing, heading)) <= within;
}

function rollStartIndex(trace: TracePoint[], frame: RunwayFrame, liftoff: number): number {
  let start = liftoff;

  while (start > 0) {
    const { moment } = trace[start - 1];

    if (!isAligned(frame, moment, ALIGNED_DEGREES)) {
      break;
    }

    start -= 1;

    if (moment.groundSpeed !== null && moment.groundSpeed < STANDING_KT) {
      break;
    }
  }

  return start;
}

function climbAfter(trace: TracePoint[], liftoff: number): Climb | null {
  const airborne = trace.slice(liftoff);
  const from = airborne.find(({ height }) => height >= CLIMB_FROM_FT);
  const to = airborne.find(({ height }) => height >= CLIMB_TO_FT);

  if (from === undefined || to === undefined || to.at === from.at) {
    return null;
  }

  const climbed = to.height - from.height;

  return {
    fromHeight: CLIMB_FROM_FT,
    toHeight: CLIMB_TO_FT,
    rate: (climbed / (to.at - from.at)) * MINUTE_MS,
    gradient: climbed / ((to.flown - from.flown) / METRES_PER_NM),
  };
}

function takeoffDebrief(moments: RecordedMoment[], index: number, runways: Runway[]): TakeoffDebrief {
  const liftoff = moments[index];
  const frame = matchRunwayFrame(runways, liftoff);
  const recorded = moments.slice(sinceLastGap(moments, index), untilNextGap(moments, index) + 1);
  const whole = traceOf(recorded, frame, liftoff.altitude);
  const liftoffIndex = whole.findIndex(({ at }) => at === liftoff.at);
  const start = rollStartIndex(whole, frame, liftoffIndex);
  const flownBefore = whole[start].flown;
  const trace = whole
    .slice(start)
    .map((point) => ({ ...point, flown: point.flown - flownBefore }))
    .filter(({ flown }) => flown <= FARTHEST_M);
  const key = trace[liftoffIndex - start];
  const roll = trace.slice(0, liftoffIndex - start + 1);

  return {
    part: DebriefPart.Takeoff,
    frame: coveringPavement(frame, roll),
    key,
    trace,
    closeUp: between(trace, key.at - TAKEOFF_WINDOW_MS.before, key.at + TAKEOFF_WINDOW_MS.after),
    configuration: configurationChanges(trace.map(({ moment }) => moment)),
    caveat: simulationCaveat(recorded, key.at),
    peakG: highestG(between(trace, key.at - PEAK_BEFORE_MS, key.at + PEAK_AFTER_LIFTOFF_MS)),
    rollStart: trace[0],
    rollLength: key.flown,
    widestOnRoll: roll.reduce((widest, point) => (Math.abs(point.right) > Math.abs(widest.right) ? point : widest)),
    climb: climbAfter(trace, liftoffIndex - start),
  };
}

function finalApproachStart(trace: TracePoint[], frame: RunwayFrame, touchdown: number): number {
  let start = touchdown;

  while (
    start > 0 &&
    -trace[start - 1].along <= FARTHEST_M &&
    isAligned(frame, trace[start - 1].moment, FINAL_HEADING_DEGREES)
  ) {
    start -= 1;
  }

  return start;
}

function crossingHeight(approach: TracePoint[]): number | null {
  const after = approach.findIndex(({ along }) => along >= 0);

  if (after < 1 || approach[after].moment.onGround) {
    return null;
  }

  const [before, past] = [approach[after - 1], approach[after]];
  const fraction = -before.along / (past.along - before.along);

  return before.height + (past.height - before.height) * fraction;
}

function flareRows(approach: TracePoint[], landing: Pick<LandingDebrief, "key" | "sinkRate" | "pitch">): FlareRow[] {
  const { key, sinkRate, pitch } = landing;
  const recent = approach.filter(({ at, moment }) => at >= key.at - FLARE_SEARCH_MS && !moment.onGround);
  const rows = FLARE_HEIGHTS.flatMap((height): FlareRow[] => {
    const above = recent.findLastIndex((point) => point.height >= height);
    const point = recent[above];

    return point === undefined
      ? []
      : [
          {
            height,
            at: point.at,
            sinkRate: point.sinkRate,
            pitch: point.moment.pitch,
            indicatedAirspeed: point.moment.indicatedAirspeed,
          },
        ];
  });

  return [...rows, { height: 0, at: key.at, sinkRate, pitch, indicatedAirspeed: key.moment.indicatedAirspeed }];
}

function runwayExit(rollout: TracePoint[], frame: RunwayFrame): TracePoint | null {
  const left = rollout.findIndex(({ right, moment }) =>
    moment.onRunway === null
      ? frame.runway !== null && Math.abs(right) > frame.width / 2
      : !moment.onRunway && !isAligned(frame, moment, ALIGNED_DEGREES),
  );

  if (left >= 1) {
    return rollout[left];
  }

  const last = rollout[rollout.length - 1];

  return isAligned(frame, last.moment, ALIGNED_DEGREES) ? null : last;
}

function landingDebrief(
  { moments, touchdowns }: ProfileRecording,
  index: number,
  runways: Runway[],
  bounces: number,
  earlierLandings: number,
): LandingDebrief {
  const touchdown = moments[index];
  const frame = matchRunwayFrame(runways, touchdown);
  const recorded = moments.slice(sinceLastGap(moments, index), untilNextGap(moments, index) + 1);
  const whole = traceOf(recorded, frame, touchdown.altitude);
  const start = finalApproachStart(
    whole,
    frame,
    whole.findIndex(({ at }) => at === touchdown.at),
  );
  const trace = whole.slice(start);
  const keyIndex = trace.findIndex(({ at }) => at === touchdown.at);
  const key = trace[keyIndex];
  const approach = trace.slice(0, keyIndex + 1);
  const rollout = trace.slice(keyIndex);
  const measured = touchdowns.find(({ at }) => Math.abs(at - key.at) <= TOUCHDOWN_MATCH_MS);
  const pitch = measured?.pitch ?? key.moment.pitch;
  const sinkRate = measured === undefined ? (trace[keyIndex - 1]?.sinkRate ?? null) : -measured.verticalSpeed;

  return {
    part: DebriefPart.Landing,
    frame: coveringPavement(
      frame,
      rollout.filter(({ moment }) => isAligned(frame, moment, ALIGNED_DEGREES)),
    ),
    key,
    trace,
    closeUp: between(trace, key.at - LANDING_WINDOW_MS.before, key.at + LANDING_WINDOW_MS.after),
    configuration: configurationChanges(approach.map(({ moment }) => moment)),
    caveat: simulationCaveat(recorded, key.at),
    peakG: highestG(between(trace, key.at - PEAK_BEFORE_MS, key.at + PEAK_AFTER_LANDING_MS)),
    sinkRate,
    isSinkFromSimulator: measured !== undefined,
    pitch,
    bank: measured?.bank ?? key.moment.bank,
    thresholdHeight: frame.runway === null ? null : crossingHeight(approach),
    exit: runwayExit(rollout, frame),
    speedMarks: SPEED_MARKS_KT.flatMap((knots) => {
      const point = rollout.find(({ moment }) => moment.groundSpeed !== null && moment.groundSpeed <= knots);

      return point === undefined || point === key ? [] : [{ knots, point }];
    }),
    flare: flareRows(approach, { key, sinkRate, pitch }),
    bounces,
    earlierLandings,
  };
}

function bouncesAfter(moments: RecordedMoment[], runs: Run[], landing: number): number {
  return runs
    .slice(landing + 1)
    .filter(
      (run) => !run.onGround && moments[run.to].at - moments[run.from].at >= BOUNCE_MS && run.to < moments.length - 1,
    ).length;
}

export function debriefFlight(
  recording: ProfileRecording,
  departureRunways: Runway[],
  landingRunways: Runway[],
): FlightDebrief {
  const { moments } = recording;
  const runs = groundRuns(moments);
  const flights = runs.flatMap((run, index) => (isAwayFromRunway(moments, run) ? [index] : []));
  const takeoff = flights.find((index) => index > 0);
  const landings = flights.filter((index) => index < runs.length - 1);
  const landing = landings.at(-1);

  return {
    takeoff: takeoff === undefined ? null : takeoffDebrief(moments, runs[takeoff].from, departureRunways),
    landing:
      landing === undefined
        ? null
        : landingDebrief(
            recording,
            runs[landing].to + 1,
            landingRunways,
            bouncesAfter(moments, runs, landing),
            landings.length - 1,
          ),
  };
}
