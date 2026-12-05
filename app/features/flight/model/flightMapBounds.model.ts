import type { LatLngTuple } from "leaflet";

export type FlightMapPositions = {
  departurePosition: LatLngTuple;
  destinationPosition: LatLngTuple;
  diversionPosition: LatLngTuple | null;
  boundsPoints: LatLngTuple[];
};
