import { DAY_MS, HOUR_MS, MINUTE_MS } from "~/shared/lib/time";

export function formatWaitingTime(since: Date, now: Date = new Date()): string {
  const elapsed = Math.max(0, now.getTime() - since.getTime());

  if (elapsed < HOUR_MS) {
    return `${Math.max(1, Math.floor(elapsed / MINUTE_MS))}m`;
  }
  if (elapsed < DAY_MS) {
    return `${Math.floor(elapsed / HOUR_MS)}h`;
  }
  return `${Math.floor(elapsed / DAY_MS)}d`;
}
