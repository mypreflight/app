import type { LatLngTuple } from "leaflet";
import type { Airport } from "~/features/airport";
import type { Operator } from "~/features/operator/model/operator.model";

export type HistoryAirport = Pick<Airport, "id" | "icaoCode" | "iataCode" | "name" | "city" | "location">;

export type HistoryOperator = Pick<Operator, "id" | "icaoCode" | "iataCode" | "shortName"> & {
  logoUrl: string | null;
};

// One closed flight as `GET /api/v1/user/me/flight-history` answers it
export type ApiHistoryFlight = {
  id: string;
  flightNumber: string;
  operator: HistoryOperator;
  departureAirport: HistoryAirport;
  destinationAirport: HistoryAirport;
  actualOffBlockTime: string | null;
  actualOnBlockTime: string | null;
  path: LatLngTuple[] | null;
};

export type HistoryFlight = {
  id: string;
  flightNumber: string;
  operator: HistoryOperator;
  departureAirport: HistoryAirport;
  destinationAirport: HistoryAirport;
  offBlock: Date | null;
  onBlock: Date | null;
  blockMinutes: number | null;
  path: LatLngTuple[] | null;
  firstLandingInCity: boolean;
};

export type HistoryFilter = {
  query: string;
  operatorId: string | null;
};

export const NO_HISTORY_FILTER: HistoryFilter = { query: "", operatorId: null };

export type HistoryMonth = {
  key: string;
  label: string;
  flights: HistoryFlight[];
  blockMinutes: number;
};

// Another airline fades the list and the globe's routes out, changes them while unseen and fades them back in
export const HISTORY_LIST_FADE_OUT_MS = 100;
export const HISTORY_LIST_FADE_IN_MS = 160;
