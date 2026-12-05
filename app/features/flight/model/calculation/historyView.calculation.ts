import { HistoryTab } from "~/features/flight/model/historyView.model";

const SIMBRIEF_TABS = new Set([HistoryTab.Route, HistoryTab.OperationalFlightPlan, HistoryTab.RunwayAnalysis]);

export function needsSimbrief(tab: HistoryTab): boolean {
  return SIMBRIEF_TABS.has(tab);
}

export function defaultHistoryTab(isSimbriefAvailable: boolean): HistoryTab {
  return isSimbriefAvailable ? HistoryTab.Route : HistoryTab.FuelAndCrew;
}
