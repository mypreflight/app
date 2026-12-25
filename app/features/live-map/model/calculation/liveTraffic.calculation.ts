import type { AirportMarker } from "~/features/airport/model/airport.model";
import { compareLiveFlights } from "~/features/live-map/model/calculation/livePhase.calculation";
import type { AirlineTraffic, AirportTraffic, LiveFlight } from "~/features/live-map/model/liveMap.model";

export function airportTraffic(airport: AirportMarker, flights: LiveFlight[]): AirportTraffic {
  const departing = flights.filter((flight) => flight.departure.icaoCode === airport.icaoCode);
  const arriving = flights.filter((flight) => flight.destination.icaoCode === airport.icaoCode);
  const total = flightsOfAirport(flights, airport.icaoCode).length;

  return { airport, departing, arriving, total };
}

export function flightsOfAirport(flights: LiveFlight[], icaoCode: string): LiveFlight[] {
  return flights
    .filter((flight) => flight.departure.icaoCode === icaoCode || flight.destination.icaoCode === icaoCode)
    .sort(compareLiveFlights);
}

export function busiestAirports(airports: AirportMarker[], flights: LiveFlight[], limit: number): AirportTraffic[] {
  return airports
    .map((airport) => airportTraffic(airport, flights))
    .filter((traffic) => traffic.total > 0)
    .sort((a, b) => b.total - a.total || a.airport.icaoCode.localeCompare(b.airport.icaoCode))
    .slice(0, limit);
}

export function airlinesOf(flights: LiveFlight[], limit: number): AirlineTraffic[] {
  const byAirline = new Map<string, AirlineTraffic>();

  for (const flight of flights) {
    const known = byAirline.get(flight.operator.icaoCode);
    byAirline.set(flight.operator.icaoCode, { operator: flight.operator, count: (known?.count ?? 0) + 1 });
  }

  return [...byAirline.values()]
    .sort((a, b) => b.count - a.count || a.operator.shortName.localeCompare(b.operator.shortName))
    .slice(0, limit);
}
