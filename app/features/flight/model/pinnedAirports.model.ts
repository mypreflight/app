import type { AtisEnd } from "~/features/airport/model/atis.model";
import type { AirportOnFlight, AirportOnFlightType } from "~/features/flight/model/flight.model";

export type PinnedFlight = {
  flightId: string;
  airportIds: string[];
};

export type FlightPins = {
  records: PinnedFlight[];
  pin: AirportOnFlight[];
  unpin: string[];
};

export type FlightUseOfAirport = {
  role: AirportOnFlightType;
  end: AtisEnd | null;
  runwayId: string | null;
  parkingPositionId: string | null;
};

export type FlightStand = {
  end: AtisEnd;
  parkingPositionId: string | null;
};

export type FlightRunway = {
  end: AtisEnd;
  runwayId: string | null;
};
