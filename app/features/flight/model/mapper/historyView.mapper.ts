import { defaultHistoryTab, needsSimbrief } from "~/features/flight/model/calculation/historyView.calculation";
import { type HistoryLocation, HistoryTab, HistoryView } from "~/features/flight/model/historyView.model";

export function resolveHistoryLocation(
  viewSlug: string | undefined,
  tabSlug: string | undefined,
  isSimbriefAvailable: boolean,
): HistoryLocation {
  const view = Object.values(HistoryView).find((candidate) => candidate === viewSlug) ?? HistoryView.History;
  const requested = Object.values(HistoryTab).find((tab) => tab === tabSlug);
  const available = requested !== undefined && (isSimbriefAvailable || !needsSimbrief(requested));

  return { view, tab: available ? requested : defaultHistoryTab(isSimbriefAvailable) };
}

export function historyFlightPath(flightId: string, view = HistoryView.History, tab?: HistoryTab): string {
  const path = `/flight-history/${flightId}`;

  if (view === HistoryView.History) {
    return path;
  }

  if (view === HistoryView.Debrief) {
    return `${path}/${HistoryView.Debrief}`;
  }

  return tab === undefined ? `${path}/${HistoryView.Documents}` : `${path}/${HistoryView.Documents}/${tab}`;
}
