import type { LatLngTuple } from "leaflet";

export type RouteFixMark = {
  key: string;
  ordinal: number | null;
  ident: string | null;
  name: string;
  etops: boolean;
  /** One of the route's ends, which the airport's own mark names. */
  isAirport: boolean;
  position: LatLngTuple;
  /** The flat map's zoom from which the name has room. */
  namedFrom: number;
};
