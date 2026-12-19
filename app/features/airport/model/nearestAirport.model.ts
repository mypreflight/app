import type { Airport } from "~/features/airport/model/airport.model";
import { FlightStatus, type StatusWindow } from "~/features/flight/model/flight.model";
import type { Runway } from "~/features/runway/model/runway.model";
import type { Coordinates } from "~/shared/models/coordinates";

export const NEAREST_AIRPORTS_LIMIT = 10;

export const NEAREST_REFETCH_DISTANCE_NM = 25;

export type NearestAirport = Airport & {
  distanceNm: number;
  runways: Runway[];
};

export type AnchorAirport = Pick<Airport, "id" | "iataCode" | "location">;

export type NearestAnchor = {
  point: Coordinates;
  airport: AnchorAirport | null;
};

export const AT_DEPARTURE: StatusWindow = { from: FlightStatus.Created, until: FlightStatus.InCruise };

export const AT_DESTINATION: StatusWindow = { from: FlightStatus.TaxiingIn, until: FlightStatus.Closed };
