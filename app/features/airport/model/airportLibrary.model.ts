import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { NearestAnchor } from "~/features/airport/model/nearestAirport.model";
import { type Flight, FlightStatus, type StatusWindow } from "~/features/flight/model/flight.model";

export enum LibraryFlightRole {
  Current = "current",
  Next = "next",
}

export type LibraryPlace = {
  anchor: NearestAnchor | null;
  locating: boolean;
  flight: Flight | null;
  flightRole: LibraryFlightRole;
  loadingFlight: boolean;
  groundSince: Date | null;
  skyTimezone: string | null;
};

export const AIRPORT_MATCH_LIMIT = 50;

export type AirportSearchResult = {
  airports: AirportMarker[];
  total: number;
};

export const LOCATING_TIMEOUT_MS = 15_000;

export const SKY_AT_DEPARTURE: StatusWindow = { from: FlightStatus.Created, until: FlightStatus.TaxiingOut };
