import type { LatLngTuple } from "leaflet";
import type { GlobeOverlay } from "~/shared/lib/globeStyle";

export type HistoryTrack = { kind: "flown"; path: LatLngTuple[] } | { kind: "planned"; path: LatLngTuple[] };

export type HistoryTracks = ReadonlyMap<string, HistoryTrack>;

export type HistoryOverviewTheme = "light" | "dark";

export const HISTORY_HIT_LAYER = "history-hit";

export type HistoryOverviewSources = GlobeOverlay["sources"];

// "out" fades the routes away, "swapped" changes them while unseen, "in" fades them back, "shown" is at rest
export type RouteFadePhase = "shown" | "out" | "swapped" | "in";

export type RouteFade = {
  ids: ReadonlySet<string>;
  phase: RouteFadePhase;
};
