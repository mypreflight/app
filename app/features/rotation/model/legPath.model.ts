import type { LatLngTuple } from "leaflet";
import type { Airport } from "~/features/airport";

export type Segment = { id: string; start: Airport; end: Airport };

export type LegPath = { id: string; positions: LatLngTuple[]; midpoint: LatLngTuple };
