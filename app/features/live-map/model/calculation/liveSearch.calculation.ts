import { compareLiveFlights } from "~/features/live-map/model/calculation/livePhase.calculation";
import type { AirportMarker, LiveFlight, LiveSearchResults } from "~/features/live-map/model/liveMap.model";

const FLIGHT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AIRPORTS_FOUND_AT_MOST = 5;
const SHORTEST_NAME_SEARCH = 3;

function compact(text: string): string {
  return text.toUpperCase().replace(/[\s-]+/g, "");
}

function flightMatches(flight: LiveFlight, code: string, words: string): boolean {
  const { operator, aircraft, departure, destination } = flight;

  return (
    compact(flight.flightNumber).includes(code) ||
    compact(flight.callsign).includes(code) ||
    compact(aircraft.registration).includes(code) ||
    aircraft.type === code ||
    operator.iataCode === code ||
    operator.icaoCode === code ||
    departure.icaoCode === code ||
    departure.iataCode === code ||
    destination.icaoCode === code ||
    destination.iataCode === code ||
    (words.length >= SHORTEST_NAME_SEARCH && operator.shortName.toLowerCase().includes(words))
  );
}

function airportMatches(airport: AirportMarker, code: string, words: string): boolean {
  return (
    airport.icaoCode === code ||
    airport.iataCode === code ||
    (words.length >= SHORTEST_NAME_SEARCH &&
      (airport.name.toLowerCase().includes(words) || airport.city.name.toLowerCase().includes(words)))
  );
}

export function flightIdIn(query: string): string | null {
  const trimmed = query.trim();

  return FLIGHT_ID.test(trimmed) ? trimmed.toLowerCase() : null;
}

export function searchLive(query: string, flights: LiveFlight[], airports: AirportMarker[]): LiveSearchResults {
  const flightId = flightIdIn(query);

  if (flightId !== null) {
    return { flights: flights.filter((flight) => flight.id === flightId), airports: [], flightId };
  }

  const code = compact(query);
  const words = query.trim().toLowerCase();

  if (code.length === 0) {
    return { flights: [], airports: [], flightId: null };
  }

  return {
    flights: flights.filter((flight) => flightMatches(flight, code, words)).sort(compareLiveFlights),
    airports: airports
      .filter((airport) => airportMatches(airport, code, words))
      .sort((a, b) => a.icaoCode.localeCompare(b.icaoCode))
      .slice(0, AIRPORTS_FOUND_AT_MOST),
    flightId: null,
  };
}
