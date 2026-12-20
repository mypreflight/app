import type {
  AirportMarker,
  ApiLiveFeed,
  ApiLiveFlight,
  LiveFeed,
  LiveFlight,
  LiveFlightAirport,
} from "~/features/live-map/model/liveMap.model";

function airportCodes(icaoCode: string, iataByIcao: ReadonlyMap<string, string>): LiveFlightAirport {
  const iataCode = iataByIcao.get(icaoCode);

  return { icaoCode, iataCode: iataCode === undefined || iataCode === "" ? icaoCode : iataCode };
}

export function toLiveFlights(flights: ApiLiveFlight[], airports: AirportMarker[]): LiveFlight[] {
  const iataByIcao = new Map(airports.map((airport) => [airport.icaoCode, airport.iataCode]));

  return flights.map((flight) => ({
    ...flight,
    departure: airportCodes(flight.departure, iataByIcao),
    destination: airportCodes(flight.destination, iataByIcao),
  }));
}

export function toLiveFeed(feed: ApiLiveFeed, airports: AirportMarker[]): LiveFeed {
  return { flights: toLiveFlights(feed.flights, airports), receivedAt: feed.receivedAt };
}
