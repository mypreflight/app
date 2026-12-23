import type { LatLngTuple } from "leaflet";

export type ConstructionKind = "area" | "building" | "taxiway";

export type ConstructionSite = {
  id: number;
  kind: ConstructionKind;
  path: LatLngTuple[];
};
