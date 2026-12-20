import type { TimeProvenance } from "~/features/flight/model/blockEvents.model";
import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import type { Rotation, RotationLeg } from "~/features/rotation/model/rotation.model";
import {
  type FlownLegRecord,
  type FlownLegs,
  type LegInProgress,
  type LegStage,
  type LegTime,
  type RotationTimeline,
  type RotationTotals,
  TIMELINE_HOUR_STEPS,
  type TimedLeg,
  type TimelineBar,
  type TimelineMark,
  type TimelineStation,
  type TimelineStop,
} from "~/features/rotation/model/rotationTimeline.model";
import { durationMinutes, HOUR_MS, MINUTE_MS, padZero } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

const EDGE_ROOM = 0.025;
const NOW_REACH_MS = 12 * HOUR_MS;
const SHORTEST_PAD_MS = 20 * MINUTE_MS;

function scheduledTime(time: Date): LegTime {
  return { time, provenance: "scheduled", scheduled: time };
}

function recordedTime(time: Date | null, scheduled: Date): LegTime {
  return time === null ? scheduledTime(scheduled) : { time, provenance: "actual", scheduled };
}

function timed(
  leg: RotationLeg,
  stage: LegStage,
  offBlock: LegTime,
  onBlock: LegTime,
  record: FlownLegRecord | undefined,
): TimedLeg {
  return {
    leg,
    stage,
    offBlock,
    onBlock,
    blockMinutes: durationMinutes(offBlock.time, onBlock.time),
    path: record?.path ?? null,
  };
}

function timeLeg(
  leg: RotationLeg,
  isRotationCanceled: boolean,
  flown: FlownLegs,
  inProgress: LegInProgress | null,
): TimedLeg {
  const record = leg.flight === null ? undefined : flown.get(leg.flight.id);

  if (leg.isCancelled || (isRotationCanceled && !leg.isFlown)) {
    return timed(leg, "cancelled", scheduledTime(leg.offBlockTime), scheduledTime(leg.onBlockTime), undefined);
  }

  if (leg.isFlown) {
    return timed(
      leg,
      "flown",
      recordedTime(record?.offBlock ?? null, leg.offBlockTime),
      recordedTime(record?.onBlock ?? null, leg.onBlockTime),
      record,
    );
  }

  if (inProgress !== null && leg.flight?.id === inProgress.id) {
    const offBlock = resolveBlockTime("offBlockTime", inProgress.timesheet);
    const onBlock = resolveBlockTime("onBlockTime", inProgress.timesheet);
    const stage = offBlock.provenance === "actual" ? "flying" : "planned";

    return timed(leg, stage, offBlock, onBlock, record);
  }

  return timed(leg, "planned", scheduledTime(leg.offBlockTime), scheduledTime(leg.onBlockTime), record);
}

export function timeLegs(rotation: Rotation, flown: FlownLegs, inProgress: LegInProgress | null): TimedLeg[] {
  return rotation.orderedLegs.map((leg) => timeLeg(leg, rotation.isCanceled, flown, inProgress));
}

function counted(legs: TimedLeg[]): TimedLeg[] {
  return legs.filter((leg) => leg.stage !== "cancelled");
}

function elapsedSoFar(leg: TimedLeg, now: Date): number {
  if (leg.stage === "flown") {
    return leg.blockMinutes;
  }

  return leg.stage === "flying" ? durationMinutes(leg.offBlock.time, now) : 0;
}

export function rotationTotals(legs: TimedLeg[], now: Date): RotationTotals {
  const flying = counted(legs);
  const first = flying.at(0);
  const last = flying.at(-1);

  return {
    legCount: legs.length,
    flownCount: legs.filter((leg) => leg.stage === "flown").length,
    blockMinutes: flying.reduce((total, leg) => total + leg.blockMinutes, 0),
    scheduledBlockMinutes: flying.reduce((total, leg) => total + leg.leg.blockTime, 0),
    flownBlockMinutes: flying.reduce((total, leg) => total + elapsedSoFar(leg, now), 0),
    outToInMinutes:
      first === undefined || last === undefined ? null : durationMinutes(first.offBlock.time, last.onBlock.time),
    isActual: flying.length > 0 && flying.every((leg) => leg.stage === "flown" && leg.onBlock.provenance === "actual"),
  };
}

function earliest(leg: TimedLeg, withSchedule: boolean): number {
  const time = leg.offBlock.time.getTime();

  return withSchedule ? Math.min(time, leg.offBlock.scheduled.getTime()) : time;
}

function latest(leg: TimedLeg, withSchedule: boolean): number {
  const time = leg.onBlock.time.getTime();

  return withSchedule ? Math.max(time, leg.onBlock.scheduled.getTime()) : time;
}

type Scale = {
  from: number;
  until: number;
  at: (time: number) => number;
};

function reachedNow(now: number | null, first: number, last: number): number[] {
  if (now === null || now < first - NOW_REACH_MS || now > last + NOW_REACH_MS) {
    return [];
  }

  return [now];
}

function timelineScale(legs: TimedLeg[], withSchedule: boolean, now: number | null): Scale {
  const first = Math.min(...legs.map((leg) => earliest(leg, withSchedule)));
  const last = Math.max(...legs.map((leg) => latest(leg, withSchedule)));
  const start = Math.min(first, ...reachedNow(now, first, last));
  const end = Math.max(last, ...reachedNow(now, first, last));
  const pad = Math.max(SHORTEST_PAD_MS, (end - start) * EDGE_ROOM);
  const from = start - pad;
  const until = end + pad;

  return { from, until, at: (time) => (time - from) / (until - from) };
}

function flownShare(leg: TimedLeg, now: number): number {
  if (leg.stage === "flown") {
    return 1;
  }
  if (leg.stage !== "flying") {
    return 0;
  }

  const start = leg.offBlock.time.getTime();
  const end = Math.max(leg.onBlock.time.getTime(), start + MINUTE_MS);

  return Math.min(1, Math.max(0, (now - start) / (end - start)));
}

function timelineBar(leg: TimedLeg, scale: Scale, now: number): TimelineBar {
  const at = scale.at(leg.offBlock.time.getTime());
  const scheduledAt = scale.at(leg.offBlock.scheduled.getTime());

  return {
    legId: leg.leg.id,
    flightNumber: leg.leg.flightNumber,
    fromIata: leg.leg.departure.iataCode,
    toIata: leg.leg.arrival.iataCode,
    stage: leg.stage,
    at,
    span: Math.max(0, scale.at(leg.onBlock.time.getTime()) - at),
    scheduledAt,
    scheduledSpan: Math.max(0, scale.at(leg.onBlock.scheduled.getTime()) - scheduledAt),
    flownShare: flownShare(leg, now),
    blockMinutes: leg.blockMinutes,
    offBlock: leg.offBlock,
    onBlock: leg.onBlock,
  };
}

function timelineStops(legs: TimedLeg[], scale: Scale): TimelineStop[] {
  const flying = counted(legs);

  return flying.slice(1).flatMap((next, index) => {
    const previous = flying[index];
    const from = previous.onBlock.time.getTime();
    const until = next.offBlock.time.getTime();

    if (until <= from || previous.leg.arrival.id !== next.leg.departure.id) {
      return [];
    }

    return [
      {
        key: `${previous.leg.id}-${next.leg.id}`,
        iataCode: previous.leg.arrival.iataCode,
        at: scale.at(from),
        span: scale.at(until) - scale.at(from),
        minutes: durationMinutes(previous.onBlock.time, next.offBlock.time),
      },
    ];
  });
}

function timelineStations(legs: TimedLeg[], scale: Scale): TimelineStation[] {
  const first = legs.at(0);
  const last = legs.at(-1);

  if (first === undefined || last === undefined) {
    return [];
  }

  const middle = legs.slice(0, -1).map(
    (leg): TimelineStation => ({
      key: `${leg.leg.id}-arrival`,
      iataCode: leg.leg.arrival.iataCode,
      at: scale.at(leg.onBlock.time.getTime()),
      edge: "middle",
    }),
  );

  return [
    {
      key: `${first.leg.id}-departure`,
      iataCode: first.leg.departure.iataCode,
      at: scale.at(first.offBlock.time.getTime()),
      edge: "start",
    },
    ...middle,
    {
      key: `${last.leg.id}-arrival`,
      iataCode: last.leg.arrival.iataCode,
      at: scale.at(last.onBlock.time.getTime()),
      edge: "end",
    },
  ];
}

function hourStep(scale: Scale, maxMarks: number): number {
  const hours = (scale.until - scale.from) / HOUR_MS;

  return TIMELINE_HOUR_STEPS.find((step) => hours / step <= maxMarks) ?? TIMELINE_HOUR_STEPS.at(-1) ?? 24;
}

function hourMarks(scale: Scale, maxMarks: number): TimelineMark[] {
  const step = hourStep(scale, Math.max(2, maxMarks)) * HOUR_MS;
  const marks: TimelineMark[] = [];

  for (let time = Math.ceil(scale.from / step) * step; time <= scale.until; time += step) {
    marks.push({ at: scale.at(time), label: `${padZero(new Date(time).getUTCHours())}z` });
  }

  return marks;
}

function dayMarks(scale: Scale): TimelineMark[] {
  const marks: TimelineMark[] = [{ at: 0, label: dateToIcaoDate(new Date(scale.from)) }];

  for (let time = Math.ceil(scale.from / (24 * HOUR_MS)) * 24 * HOUR_MS; time < scale.until; time += 24 * HOUR_MS) {
    if (time > scale.from) {
      marks.push({ at: scale.at(time), label: dateToIcaoDate(new Date(time)) });
    }
  }

  return marks;
}

function isUnderway(legs: TimedLeg[]): boolean {
  return legs.some((leg) => leg.stage === "planned" || leg.stage === "flying");
}

export function rotationTimeline(
  legs: TimedLeg[],
  now: Date,
  maxHourMarks: number,
  withSchedule: boolean,
): RotationTimeline | null {
  if (legs.length === 0) {
    return null;
  }

  const scale = timelineScale(legs, withSchedule, isUnderway(legs) ? now.getTime() : null);
  const nowAt = scale.at(now.getTime());

  return {
    bars: legs.map((leg) => timelineBar(leg, scale, now.getTime())),
    stops: timelineStops(legs, scale),
    stations: timelineStations(legs, scale),
    hours: hourMarks(scale, maxHourMarks),
    days: dayMarks(scale),
    now: isUnderway(legs) && nowAt > 0 && nowAt < 1 ? nowAt : null,
  };
}

export function nextBlockEvent(legs: TimedLeg[]): TimedLeg | null {
  return legs.find((leg) => leg.stage === "flying" || leg.stage === "planned") ?? null;
}

export function combinedProvenance(first: TimeProvenance, second: TimeProvenance): TimeProvenance {
  if (first === "actual" && second === "actual") {
    return "actual";
  }

  return first === "scheduled" && second === "scheduled" ? "scheduled" : "estimated";
}

export function punctualityMinutes(time: LegTime): number | null {
  if (time.provenance === "scheduled") {
    return null;
  }

  return Math.round((time.time.getTime() - time.scheduled.getTime()) / MINUTE_MS);
}
