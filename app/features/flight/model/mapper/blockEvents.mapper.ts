import type { BlockEvent, BlockEventKey } from "~/features/flight/model/blockEvents.model";
import { formatCompactDuration, getTimeDifferenceInMinutes } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

const NEXT_ACTION_LABELS: Record<BlockEventKey, string> = {
  offBlockTime: "off-block",
  takeoffTime: "takeoff",
  arrivalTime: "arrival",
  onBlockTime: "on-block",
};

const OVERDUE_DURATION_LIMIT_MINUTES = 24 * 60;

export function nextActionCaption(event: BlockEvent, now: Date): string {
  const minutes = getTimeDifferenceInMinutes(now, event.time);

  if (minutes > 0) {
    return `Time to ${NEXT_ACTION_LABELS[event.key]}: ${formatCompactDuration(minutes)}`;
  }

  const overdueMinutes = -minutes;

  if (overdueMinutes <= 1) {
    return `${event.label} due now`;
  }

  if (overdueMinutes < OVERDUE_DURATION_LIMIT_MINUTES) {
    return `${event.label} overdue: ${formatCompactDuration(overdueMinutes)}`;
  }

  return `${event.label} overdue since ${dateToIcaoDate(event.time)}`;
}

const NON_BREAKING_HYPHEN = "‑";

function withUnbreakableHyphens(label: string): string {
  return label.replaceAll("-", NON_BREAKING_HYPHEN);
}

export function blockEventLabel(event: BlockEvent): string {
  if (event.provenance === "estimated") {
    return withUnbreakableHyphens(`Est. ${NEXT_ACTION_LABELS[event.key]}`);
  }

  if (event.provenance === "scheduled") {
    return withUnbreakableHyphens(`Sched. ${NEXT_ACTION_LABELS[event.key]}`);
  }

  return withUnbreakableHyphens(event.label);
}
