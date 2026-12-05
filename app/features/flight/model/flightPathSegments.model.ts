import type { LatLngTuple } from "leaflet";

export type ColoredSegment = {
  positions: LatLngTuple[];
  color: string;
  id: number;
};
