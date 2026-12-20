import type { LatLngTuple } from "leaflet";

export type RouteTrackKind = "flown" | "planned";

export type RouteTrack = {
  legId: string;
  kind: RouteTrackKind;
  path: LatLngTuple[];
};

export type RouteTheme = "light" | "dark";

export const ROUTE_HIT_LAYER = "rotation-route-hit";
