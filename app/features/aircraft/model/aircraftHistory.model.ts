import type { Airframe } from "~/features/airframe/model/airframe.model";
import type { HistoryAirport, HistoryOperator } from "~/features/flight/model/flightHistory.model";

export type ApiAircraftHistoryFlight = {
  id: string;
  flightNumber: string;
  departureAirport: HistoryAirport;
  destinationAirport: HistoryAirport;
  landingAirport: HistoryAirport | null;
  actualOffBlockTime: string | null;
  actualOnBlockTime: string | null;
};

export type ApiAircraftHistoryEntry = {
  id: string;
  registration: string;
  airframe: Airframe;
  livery: string;
  isConfirmed: boolean;
  operator: HistoryOperator;
  lastAirport: HistoryAirport | null;
  lastAirportUpdatedAt: string | null;
  flights: ApiAircraftHistoryFlight[];
};

export type AircraftHistoryFlight = Pick<
  ApiAircraftHistoryFlight,
  "id" | "flightNumber" | "departureAirport" | "destinationAirport" | "landingAirport"
> & {
  offBlock: Date | null;
  onBlock: Date | null;
  blockMinutes: number | null;
};

export type AircraftHistoryRoute = {
  key: string;
  from: HistoryAirport;
  to: HistoryAirport;
  flights: number;
};

export enum AircraftWhereaboutsKind {
  WithYou = "with_you",
  WhereYouLeftIt = "where_you_left_it",
  Moved = "moved",
  Unknown = "unknown",
}

export type AircraftWithYou = {
  kind: AircraftWhereaboutsKind.WithYou;
  flight: AircraftHistoryFlight;
};

export type AircraftWhereYouLeftIt = {
  kind: AircraftWhereaboutsKind.WhereYouLeftIt;
  airport: HistoryAirport;
};

export type AircraftMoved = {
  kind: AircraftWhereaboutsKind.Moved;
  airport: HistoryAirport;
  leftAt: HistoryAirport;
  leftOn: Date | null;
};

export type AircraftWhereaboutsUnknown = {
  kind: AircraftWhereaboutsKind.Unknown;
  leftAt: HistoryAirport | null;
};

export type AircraftWhereabouts = AircraftWithYou | AircraftWhereYouLeftIt | AircraftMoved | AircraftWhereaboutsUnknown;

export type AircraftHistoryEntry = Pick<
  ApiAircraftHistoryEntry,
  "id" | "registration" | "airframe" | "livery" | "isConfirmed" | "operator" | "lastAirport"
> & {
  flights: AircraftHistoryFlight[];
  blockMinutes: number;
  firstFlown: Date | null;
  lastFlown: Date | null;
  routes: AircraftHistoryRoute[];
  whereabouts: AircraftWhereabouts;
};

export type AircraftHistoryAirline = {
  operator: HistoryOperator;
  aircraft: AircraftHistoryEntry[];
  flights: number;
  blockMinutes: number;
};

export type AircraftHistoryTotals = {
  airframes: number;
  types: number;
  airlines: number;
  blockMinutes: number;
};

export type AircraftHistoryFilter = {
  query: string;
  airline: string | null;
};

export const NO_AIRCRAFT_HISTORY_FILTER: AircraftHistoryFilter = { query: "", airline: null };

export const AIRCRAFT_HISTORY_QUERY_PARAM = "q";

export const AIRCRAFT_HISTORY_AIRLINE_PARAM = "airline";

export const CARD_ROUTES_SHOWN = 2;

export type AircraftHistoryStatus = "loading" | "ready" | "failed";
