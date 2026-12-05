import { defaultHistoryTab, needsSimbrief } from "~/features/flight/model/calculation/historyView.calculation";
import { type HistoryLocation, HistoryTab, HistoryView } from "~/features/flight/model/historyView.model";

export function resolveHistoryLocation(
  viewSlug: string | undefined,
  tabSlug: string | undefined,
  isSimbriefAvailable: boolean,
): HistoryLocation {
  const view = viewSlug === HistoryView.Documents ? HistoryView.Documents : HistoryView.History;
  const requested = Object.values(HistoryTab).find((tab) => tab === tabSlug);
  const available = requested !== undefined && (isSimbriefAvailable || !needsSimbrief(requested));

  return { view, tab: available ? requested : defaultHistoryTab(isSimbriefAvailable) };
}

export function historyFlightPath(flightId: string, view = HistoryView.History, tab?: HistoryTab): string {
  const path = `/flight-history/${flightId}`;

  if (view === HistoryView.History) {
    return path;
  }

  return tab === undefined ? `${path}/${HistoryView.Documents}` : `${path}/${HistoryView.Documents}/${tab}`;
}
