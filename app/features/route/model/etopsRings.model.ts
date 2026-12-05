import type { LatLngTuple } from "leaflet";

export type EtopsRingSpec = {
  kind: "rule" | "threshold";
  radiusNm: number;
  title: string;
};

export type EtopsRing = {
  key: string;
  kind: EtopsRingSpec["kind"];
  path: LatLngTuple[];
  title: string;
  titlePosition: LatLngTuple;
};
