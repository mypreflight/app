import type { AirportOnFlight } from "~/features/flight/model/flight.model";

export type PinnedFlight = {
  flightId: string;
  airportIds: string[];
};

export type FlightPins = {
  records: PinnedFlight[];
  pin: AirportOnFlight[];
  unpin: string[];
};
