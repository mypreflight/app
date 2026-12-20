import type { LatLngTuple } from "leaflet";
import type { GlobeOverlay } from "~/shared/lib/globeStyle";

// The path flown of each flight that recorded one, by flight id. A flight without one is never drawn.
export type HistoryTracks = ReadonlyMap<string, LatLngTuple[]>;

export type HistoryOverviewTheme = "light" | "dark";

export const HISTORY_HIT_LAYER = "history-hit";

// The globe starts with the latest flights shown and adds the others as their rows scroll into view
export const HISTORY_LATEST_DRAWN = 30;

export type HistoryOverviewSources = GlobeOverlay["sources"];

// "out" fades the routes away, "swapped" changes them while unseen, "in" fades them back, "shown" is at rest
export type RouteFadePhase = "shown" | "out" | "swapped" | "in";

export type RouteFade = {
  ids: ReadonlySet<string>;
  phase: RouteFadePhase;
};
