import type { LatLngTuple } from "leaflet";

export type NavaidKind = "localizer" | "glideslope" | "vor" | "vor-dme" | "vortac";

export type Navaid = {
  id: number;
  kind: NavaidKind;
  code: string | null;
  frequency: string | null;
  runway: string | null;
  bearing: number | null;
  position: LatLngTuple;
};
