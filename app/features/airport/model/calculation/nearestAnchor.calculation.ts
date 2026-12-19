import type { Airport } from "~/features/airport/model/airport.model";
import {
  type AnchorAirport,
  AT_DEPARTURE,
  AT_DESTINATION,
  NEAREST_REFETCH_DISTANCE_NM,
  type NearestAnchor,
} from "~/features/airport/model/nearestAirport.model";
import type { Flight, FlightPathElement } from "~/features/flight/model/flight.model";
import { isWithin } from "~/features/flight/model/policy/lifecycle.policy";
import { distanceInNauticalMiles } from "~/shared/lib/greatCircle";

export function anchorAt(airport: AnchorAirport): NearestAnchor {
  return { point: airport.location, airport };
}

export function flightAnchor(flight: Flight, position: FlightPathElement | null): NearestAnchor | null {
  if (isWithin(flight.status, AT_DEPARTURE)) {
    return anchorAt(flight.departureAirport);
  }

  if (isWithin(flight.status, AT_DESTINATION) && !flight.isFlightDiverted) {
    return anchorAt(flight.destinationAirport);
  }

  return position ? { point: { latitude: position.latitude, longitude: position.longitude }, airport: null } : null;
}

export function anchorsDiffer(fetched: NearestAnchor, now: NearestAnchor): boolean {
  if (fetched.airport || now.airport) {
    return fetched.airport?.id !== now.airport?.id;
  }

  return distanceInNauticalMiles(fetched.point, now.point) >= NEAREST_REFETCH_DISTANCE_NM;
}

export function isAnchorAirport(anchor: NearestAnchor | null, airportId: string): boolean {
  return anchor?.airport?.id === airportId;
}

export function distanceFromAnchor(anchor: NearestAnchor, airport: Pick<Airport, "location">): number {
  return Math.round(distanceInNauticalMiles(anchor.point, airport.location));
}
