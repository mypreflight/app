import type { AirportMarker } from "~/features/airport/model/airport.model";
import type {
  ApiLiveFeed,
  ApiLiveFlight,
  ApiRecentFlight,
  LiveFeed,
  LiveFlight,
  LiveFlightAirport,
  RecentFlight,
} from "~/features/live-map/model/liveMap.model";

function airportCodes(icaoCode: string, iataByIcao: ReadonlyMap<string, string>): LiveFlightAirport {
  const iataCode = iataByIcao.get(icaoCode);

  return { icaoCode, iataCode: iataCode === undefined || iataCode === "" ? icaoCode : iataCode };
}

function iataCodesOf(airports: AirportMarker[]): ReadonlyMap<string, string> {
  return new Map(airports.map((airport) => [airport.icaoCode, airport.iataCode]));
}

export function toLiveFlights(flights: ApiLiveFlight[], airports: AirportMarker[]): LiveFlight[] {
  const iataByIcao = iataCodesOf(airports);

  return flights.map((flight) => ({
    ...flight,
    departure: airportCodes(flight.departure, iataByIcao),
    destination: airportCodes(flight.destination, iataByIcao),
  }));
}

export function toLiveFeed(feed: ApiLiveFeed, airports: AirportMarker[]): LiveFeed {
  return { flights: toLiveFlights(feed.flights, airports), receivedAt: feed.receivedAt };
}

export function toRecentFlights(flights: ApiRecentFlight[], airports: AirportMarker[]): RecentFlight[] {
  const iataByIcao = iataCodesOf(airports);

  return flights.map((flight) => ({
    ...flight,
    departure: airportCodes(flight.departure, iataByIcao),
    destination: airportCodes(flight.destination, iataByIcao),
    diversion: flight.diversion === null ? null : airportCodes(flight.diversion, iataByIcao),
    onBlockTime: new Date(flight.onBlockTime),
  }));
}
