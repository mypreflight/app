import type { LatLngTuple } from "leaflet";

export enum GroundKind {
  Stand = "stand",
  Gate = "gate",
  Taxiway = "taxiway",
}

/** A stand or gate has a place, a taxiway the lines it is made of. */
export type FoundGround = {
  key: string;
  kind: GroundKind;
  name: string;
  note: string | null;
  place: LatLngTuple | null;
  lines: LatLngTuple[][];
};
