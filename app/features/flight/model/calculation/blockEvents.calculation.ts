import {
  BLOCK_EVENTS,
  type BlockEvent,
  type BlockEventKey,
  type BlockTimeSummary,
  type ReachedLeg,
  type TimeProvenance,
} from "~/features/flight/model/blockEvents.model";
import type { Schedule, Timesheet } from "~/features/flight/model/flight.model";
import { durationMinutes, getTimeDifferenceInMinutes } from "~/shared/lib/time";

export function resolveBlockTime(
  key: BlockEventKey,
  timesheet: Timesheet,
): { time: Date; provenance: TimeProvenance; scheduled: Date } {
  const scheduled = timesheet.scheduled[key];
  const actual = (timesheet.actual as Schedule | undefined)?.[key] ?? null;

  if (actual !== null) {
    return { time: actual, provenance: "actual", scheduled };
  }

  const predicted = timesheet.predicted?.[key] ?? null;
  if (predicted !== null) {
    return { time: predicted, provenance: "estimated", scheduled };
  }

  const estimated = timesheet.estimated?.[key];
  if (estimated !== undefined) {
    return { time: estimated, provenance: "estimated", scheduled };
  }

  return { time: scheduled, provenance: "scheduled", scheduled };
}

export function combinedProvenance(first: TimeProvenance, second: TimeProvenance): TimeProvenance {
  if (first === "actual" && second === "actual") {
    return "actual";
  }

  return first === "scheduled" && second === "scheduled" ? "scheduled" : "estimated";
}

export function blockTimeSummary(timesheet: Timesheet): BlockTimeSummary {
  const offBlock = resolveBlockTime("offBlockTime", timesheet);
  const onBlock = resolveBlockTime("onBlockTime", timesheet);
  const minutes = durationMinutes(offBlock.time, onBlock.time);
  const scheduledMinutes = durationMinutes(timesheet.scheduled.offBlockTime, timesheet.scheduled.onBlockTime);
  const provenance = combinedProvenance(offBlock.provenance, onBlock.provenance);

  return {
    minutes,
    scheduledMinutes,
    provenance: provenance === "estimated" && minutes === scheduledMinutes ? "scheduled" : provenance,
  };
}

export function reachedLeg(events: BlockEvent[]): ReachedLeg {
  let lastReached = -1;
  events.forEach((event, index) => {
    if (event.provenance === "actual") {
      lastReached = index;
    }
  });

  if (lastReached === -1) {
    return { from: null, to: null };
  }

  return { from: events[lastReached], to: events[lastReached + 1] ?? null };
}

export function nextAction(events: BlockEvent[]): BlockEvent | null {
  const leg = reachedLeg(events);

  if (leg.from === null) {
    return events[0] ?? null;
  }

  return leg.to;
}

export function offBlockEvent(events: BlockEvent[]): BlockEvent {
  return events[0];
}

export function onBlockEvent(events: BlockEvent[]): BlockEvent {
  return events[events.length - 1];
}

export function blockReference(events: BlockEvent[]): BlockEvent {
  const offBlock = offBlockEvent(events);

  return offBlock.provenance === "actual" ? onBlockEvent(events) : offBlock;
}

export function axisProgress(leg: ReachedLeg, legProgressPercent: number): number {
  if (leg.from === null) {
    return 0;
  }

  if (leg.to === null) {
    return 100;
  }

  const fraction = Math.min(Math.max(legProgressPercent, 0), 100) / 100;

  return leg.from.position + (leg.to.position - leg.from.position) * fraction;
}

export function resolveBlockEvents(timesheet: Timesheet): BlockEvent[] {
  const resolved = BLOCK_EVENTS.map(({ key, label }) => ({ key, label, ...resolveBlockTime(key, timesheet) }));

  const first = resolved[0].time;
  const span = durationMinutes(first, resolved[resolved.length - 1].time);

  return resolved.map(({ key, label, time, provenance, scheduled }) => ({
    key,
    label,
    time,
    provenance,
    delayMinutes: provenance === "scheduled" ? null : getTimeDifferenceInMinutes(scheduled, time),
    position: span === 0 ? 0 : (durationMinutes(first, time) / span) * 100,
  }));
}
