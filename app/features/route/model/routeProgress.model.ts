import type { LatLngTuple } from "leaflet";

export type RouteProgress = {
  passed: LatLngTuple[];
  ahead: LatLngTuple[];
};
