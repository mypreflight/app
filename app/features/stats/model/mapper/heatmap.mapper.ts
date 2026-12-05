import type { HeatmapDay } from "~/features/stats/model/heatmap.model";
import { MONTHS_SHORT } from "~/shared/lib/date";
import { formatDuration } from "~/shared/lib/time";

export function formatDayDate(date: Date): string {
  return `${String(date.getUTCDate()).padStart(2, "0")} ${MONTHS_SHORT[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function describeDay(day: HeatmapDay): string {
  const when = formatDayDate(day.date);

  if (day.totals.flights === 0) {
    return `${when} · no flights`;
  }

  const flights = `${day.totals.flights} ${day.totals.flights === 1 ? "flight" : "flights"}`;
  return `${when} · ${flights} · ${formatDuration(day.totals.blockMinutes)} block`;
}
