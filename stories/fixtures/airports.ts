import type { Airport, AirportMarker, ManagedAirport } from "~/features/airport/model/airport.model";
import type { Coordinates } from "~/shared/models/coordinates";

export function settledAirport(airport: Airport): ManagedAirport {
  return {
    aerodromeType: null,
    annualPassengers: null,
    ...airport,
    awaitsOsmUpdate: false,
    osmUpdateFailure: null,
    lastDataUpdate: null,
  };
}

/** An airport as the light list holds it: no outline, continent or grade. */
export function airportMarker(airport: Airport): AirportMarker {
  const { id, icaoCode, iataCode, name, city, country, timezone, location } = airport;

  return { id, icaoCode, iataCode, name, city, country, timezone, location };
}

/** Serves the outlines the way the app reads them, one airport at a time. */
export function outlinesOf(airports: Airport[]): (airportId: string) => Promise<Coordinates[] | null> {
  return async (airportId) => airports.find(({ id }) => id === airportId)?.shape ?? null;
}
