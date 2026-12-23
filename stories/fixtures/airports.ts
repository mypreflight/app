import type { Airport, ManagedAirport } from "~/features/airport/model/airport.model";

export function settledAirport(airport: Airport): ManagedAirport {
  return { ...airport, awaitsOsmUpdate: false, osmUpdateFailure: null, lastDataUpdate: null };
}
