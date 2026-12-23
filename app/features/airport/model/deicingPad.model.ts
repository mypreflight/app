import type { LatLngTuple } from "leaflet";

export type MappedApron = {
  id: number;
  ref: string | null;
  aeroway: string;
  texts: string[];
  path: LatLngTuple[];
};

export type DeicingPad = {
  id: number;
  name: string;
  path: LatLngTuple[];
  center: LatLngTuple;
};
