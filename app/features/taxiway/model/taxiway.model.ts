import type { LatLngTuple } from "leaflet";

export type TaxiwayColor = "yellow" | "blue" | "orange" | "green" | "red";

export type Taxiway = {
  id: number;
  ref: string | null;
  color?: TaxiwayColor;
  maxSpan?: number;
  oneway?: boolean;
  disused?: boolean;
  path: LatLngTuple[];
};

export type HoldingPoint = {
  id: number;
  kind: string;
  ref: string | null;
  position: LatLngTuple;
  bearing: number;
  left: number;
  right: number;
};
