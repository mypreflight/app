import type { LatLngTuple } from "leaflet";

export type AirportBuildingKind = "hangar" | "cargo" | "fire-station" | "other";

export type AirportBuilding = {
  id: number;
  kind: AirportBuildingKind;
  name: string | null;
  path: LatLngTuple[];
};

export type ControlTower = {
  id: number;
  position: LatLngTuple;
};
