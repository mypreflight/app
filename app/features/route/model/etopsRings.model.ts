import type { LatLngTuple } from "leaflet";

export type EtopsRingSpec = {
  kind: "rule" | "threshold";
  radiusNm: number;
  /** The figure on the map: 60 "min", or a radius in "nm" where the plan gives no minutes. */
  value: number;
  unit: string;
};

export type EtopsRing = {
  key: string;
  kind: EtopsRingSpec["kind"];
  path: LatLngTuple[];
  airport: string;
  centre: LatLngTuple;
  value: number;
  unit: string;
};

/** A stretch of the rule's limit around the place where the route crosses it. */
export type EtopsRingArc = {
  key: string;
  path: LatLngTuple[];
  ring: EtopsRing;
};

export type EtopsRingLabel = {
  key: string;
  ring: EtopsRing;
  position: LatLngTuple;
  /** The flat map's zoom from which it has room. */
  shownFrom: number;
};

export type RingAirport = {
  icaoCode: string;
  position: LatLngTuple;
};
