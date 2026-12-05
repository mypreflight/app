import type { ManifestReconciliation } from "~/features/flight/model/reconciliation.model";

function passengerCount(count: number): string {
  return count === 1 ? "1 passenger" : `${count} passengers`;
}

export function describeReconciliation({ added, noShows }: ManifestReconciliation): string {
  if (added > 0 && noShows > 0) {
    return `Manifest reconciled: ${passengerCount(added)} added, ${noShows} recorded as ${noShows === 1 ? "a no-show" : "no-shows"}.`;
  }

  if (added > 0) {
    return `Manifest reconciled: ${passengerCount(added)} added to free seats.`;
  }

  return `Manifest reconciled: ${passengerCount(noShows)} recorded as ${noShows === 1 ? "a no-show" : "no-shows"}.`;
}
