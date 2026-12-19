import type { AirportLayout } from "~/features/airport/hooks/useAirportLayout";
import { AirportOnFlightType, type Flight, FlightStatus } from "~/features/flight";
import type { GroundStop } from "~/features/flight/hooks/useGroundStop";
import { TravelStatus, TravelType, UserTravel } from "~/features/travel/model/travel.model";
import { flightFixture, flownTrack } from "./flights";
import newYork from "./new-york-layout.json";

const HOUR = 3_600_000;

export const newYorkLayout = newYork as unknown as AirportLayout;

export const newYorkLayoutWithoutStand: AirportLayout = { ...newYorkLayout, stand: null, standTerminal: null };

const arrivalFlight = flightFixture({ route: "longHaul", status: FlightStatus.Closed });

export function groundStopAfterFlight(hoursOnGround = 4.6): GroundStop {
  return {
    airport: arrivalFlight.destinationAirport,
    since: new Date(Date.now() - hoursOnGround * HOUR),
    sinceEvent: "On-block",
    arrivedOn: arrivalFlight,
  };
}

export const departureAirportOfArrival = arrivalFlight.departureAirport;

// DLH400 flown with the Transponder on, across the North Atlantic well north of its great circle
const trackedArrivalFlight = flightFixture({ route: "longHaul", status: FlightStatus.Closed });
trackedArrivalFlight.hasFlightPath = true;

export const trackedArrivalTrack = flownTrack(trackedArrivalFlight, [
  [50.0333, 8.5706],
  [56, -10],
  [61, -20],
  [62, -30],
  [61, -40],
  [57, -50],
  [40.6398, -73.7789],
]);

export function groundStopAfterTrackedFlight(hoursOnGround = 4.6): GroundStop {
  return { ...groundStopAfterFlight(hoursOnGround), arrivedOn: trackedArrivalFlight };
}

export function groundStopAfterDeadHead(hoursOnGround = 1.25): GroundStop {
  return {
    airport: arrivalFlight.destinationAirport,
    since: new Date(Date.now() - hoursOnGround * HOUR),
    sinceEvent: "Arrival",
    arrivedOn: null,
  };
}

export function flightFromNewYork(): Flight {
  const flight = flightFixture({ route: "longHaul", status: FlightStatus.Ready });
  const swapped: Partial<Record<AirportOnFlightType, AirportOnFlightType>> = {
    [AirportOnFlightType.Departure]: AirportOnFlightType.Destination,
    [AirportOnFlightType.Destination]: AirportOnFlightType.Departure,
  };

  flight.airports = flight.airports.map((airport) => ({ ...airport, type: swapped[airport.type] ?? airport.type }));

  return flight;
}

export function travelAfterFlight(type: TravelType = TravelType.PerformingFlight): UserTravel {
  const { departureAirport, destinationAirport } = arrivalFlight;

  return new UserTravel({
    id: "7c3f8e1a-5d2b-4f6a-9e1c-2b8d4a6f0c31",
    userId: "fcf6f4bc-290d-43a9-843c-409cd47e143d",
    type,
    status: TravelStatus.Finished,
    departureAirport: { id: departureAirport.id, name: departureAirport.name, iataCode: departureAirport.iataCode },
    destinationAirport: {
      id: destinationAirport.id,
      name: destinationAirport.name,
      iataCode: destinationAirport.iataCode,
    },
    distance: 3350,
    flightId: type === TravelType.PerformingFlight ? arrivalFlight.id : null,
    createdAt: new Date(Date.now() - 12 * HOUR).toISOString(),
    updatedAt: null,
  });
}
