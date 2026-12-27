import type { MapIntent } from "~/app-state/useMapSettings";
import type { BriefingDocument } from "~/features/flight/model/briefingDocument.model";

/** The views of a flight, in the order a crew lives them. */
export enum TrackingView {
  Preflight = "preflight",
  TaxiOut = "taxi-out",
  Cruise = "cruise",
  Oceanic = "oceanic",
  Approach = "approach",
  TaxiIn = "taxi-in",
  Debrief = "debrief",
}

export type TrackingLocation = {
  view: TrackingView;
  document: BriefingDocument | null;
};

/** The moments of the planned route that move a flight from one view to the next. */
export type RouteMilestones = {
  hasOceanicSector: boolean;
  oceanicEntry: Date | null;
  oceanicExit: Date | null;
  topOfDescent: Date | null;
};

export const NO_ROUTE_MILESTONES: RouteMilestones = {
  hasOceanicSector: false,
  oceanicEntry: null,
  oceanicExit: null,
  topOfDescent: null,
};

/** Starts around the airport at takeoff and widens with the flight. The rings belong to the crossing. */
export const FLOWN_SO_FAR: MapIntent = {
  label: "Departure to aircraft",
  view: { centerOn: "flown", autoCenter: true },
  layers: { etopsDisplay: "hide" },
};

export const WHOLE_ROUTE: MapIntent = {
  label: "Whole route",
  view: { centerOn: "route", autoCenter: true },
};

/** The oceanic view frames the crossing by itself, so nothing pulls the map back to the whole route. */
export const CROSSING: MapIntent = {
  label: "Crossing",
  view: { centerOn: "route", autoCenter: false },
  layers: { etopsDisplay: "show", natDisplay: "dim", pacotsDisplay: "dim" },
};
