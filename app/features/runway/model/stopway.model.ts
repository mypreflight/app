import type { LatLngTuple } from "leaflet";

export type Stopway = {
  id: number;
  width: number;
  path: [LatLngTuple, LatLngTuple];
};
