import type { LatLngTuple } from "leaflet";

export type RouteFixMark = {
  key: string;
  ordinal: number | null;
  name: string;
  etops: boolean;
  position: LatLngTuple;
};
