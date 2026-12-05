import type { LatLngTuple } from "leaflet";

export type SmoothedFlightPoint = {
  position: LatLngTuple;
  altitude: number | undefined;
};
