import type { MapView } from "~/app-state/useMapSettings";
import type { BriefingDocument, BriefingPhase } from "~/features/flight/model/briefingPhase.model";

export enum TrackingView {
  Briefing = "briefing",
  Tracking = "tracking",
  Debrief = "debrief",
}

export type TrackingLocation = {
  view: TrackingView;
  phase: BriefingPhase | null;
  document: BriefingDocument | null;
};

export const WHOLE_ROUTE: MapView = {
  centerOn: "route",
  autoCenter: true,
  runwayDisplay: "assigned",
  terminalDisplay: "none",
  gateDisplay: "none",
  parkingPositionDisplay: "none",
};
