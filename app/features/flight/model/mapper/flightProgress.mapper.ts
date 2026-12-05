import { MINUTE_MS } from "~/shared/lib/time";

export function humanDuration(fromNow: number): string | null {
  const minutes = Math.round(fromNow / MINUTE_MS);
  if (minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours > 0) return `${hours}h ${remainder}m`;
  return `${remainder} min`;
}
