import type { LatLngTuple } from "leaflet";

export type LocationGlobeFrame = {
  width: number;
  stretch: number;
};

export type GlobeAircraft = {
  position: LatLngTuple;
  track: number | null;
};

export type GlobeFlight = {
  route: LatLngTuple[];
  flown: LatLngTuple[];
  aircraft: GlobeAircraft | null;
};
