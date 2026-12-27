import type { MapIntent } from "~/app-state/useMapSettings";
import { WHOLE_ROUTE } from "~/features/flight/model/trackingView.model";

export enum HistoryView {
  History = "history",
  Debrief = "debrief",
  Documents = "documents",
}

export enum HistoryTab {
  Route = "route",
  FuelAndCrew = "fuel-and-crew",
  Passengers = "passengers",
  Cargo = "cargo",
  OperationalFlightPlan = "ofp",
  RunwayAnalysis = "runway-analysis",
  Events = "events",
  Delays = "delays",
}

export type HistoryLocation = {
  view: HistoryView;
  tab: HistoryTab;
};

export const HISTORY_MAP_INTENT: MapIntent = { label: "Whole flight", view: WHOLE_ROUTE.view };
