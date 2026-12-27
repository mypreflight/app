import type { ResolvedBlockTime } from "~/features/flight/model/blockEvents.model";
import { formatCompactDuration, getTimeDifferenceInMinutes, MINUTE_MS } from "~/shared/lib/time";

function wholeMinutes(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / MINUTE_MS);
}

/** How far a moment is from now: "in 24 min", "now", "5 min ago". */
export function untilWords(at: Date, now: Date): string {
  const minutes = wholeMinutes(now, at);

  if (minutes === 0) {
    return "now";
  }

  return minutes > 0 ? `in ${formatCompactDuration(minutes)}` : `${formatCompactDuration(-minutes)} ago`;
}

export function punctualityWords(at: Date, scheduled: Date): string {
  const minutes = getTimeDifferenceInMinutes(scheduled, at);

  if (minutes === 0) {
    return "on time";
  }

  return `${formatCompactDuration(Math.abs(minutes))} ${minutes > 0 ? "late" : "early"}`;
}

/** "Estimated landing", or "Landing" once it has happened. */
export function momentLabel(event: string, { provenance }: ResolvedBlockTime): string {
  if (provenance === "actual") {
    return event;
  }

  return `${provenance === "estimated" ? "Estimated" : "Scheduled"} ${event.toLowerCase()}`;
}
