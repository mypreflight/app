import type { Airport } from "~/features/airport";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import { distanceInNauticalMiles } from "~/shared/lib/greatCircle";

const ON_THE_AIRPORT_NM = 5;

export function isAircraftAt(
  { location }: Pick<Airport, "location">,
  aircraft: FlightPathElement | undefined,
): boolean {
  return aircraft !== undefined && distanceInNauticalMiles(location, aircraft) < ON_THE_AIRPORT_NM;
}
