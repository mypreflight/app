import type { FlightPathElement } from "~/features/flight/model/flight.model";

/** What the aircraft has flown or taxied since then, by the aircraft's own clock. */
export function pathSince(path: FlightPathElement[], since: Date | null): FlightPathElement[] {
  return since === null ? [] : path.filter(({ date }) => new Date(date) >= since);
}
