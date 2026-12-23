import type { LatLngTuple } from "leaflet";

export type JetBridge = {
  id: number;
  movable: boolean;
  path: LatLngTuple[];
};
