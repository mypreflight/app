import type { LatLngTuple } from "leaflet";

/** How far a label or a mark reaches around its place on the map, in pixels. */
export type LabelBox = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export type PlacedLabel = {
  position: LatLngTuple;
  box: LabelBox;
};

export type NamedLabel = PlacedLabel & {
  key: string;
};
