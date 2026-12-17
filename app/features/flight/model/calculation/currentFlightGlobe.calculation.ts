import type { LatLngTuple } from "leaflet";
import type { Airport } from "~/features/airport";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import type { FlightPhase } from "~/features/flight/model/flightProgress.model";
import type { GlobeFlight } from "~/features/flight/model/locationGlobe.model";
import { pointAlongGreatCircle } from "~/shared/lib/greatCircle";

const ROUTE_STEPS = 120;

export function airportPosition(airport: Pick<Airport, "location">): LatLngTuple {
  return [airport.location.latitude, airport.location.longitude];
}

function greatCircleLine(from: LatLngTuple, to: LatLngTuple): LatLngTuple[] {
  return Array.from({ length: ROUTE_STEPS + 1 }, (_, step) => pointAlongGreatCircle(from, to, step / ROUTE_STEPS));
}

function trackPoints(path: FlightPathElement[]): LatLngTuple[] {
  return path.map(({ latitude, longitude }): LatLngTuple => [latitude, longitude]);
}

export function currentFlightGlobe(
  phase: FlightPhase,
  departure: LatLngTuple,
  destination: LatLngTuple,
  path: FlightPathElement[],
): GlobeFlight {
  const planned = greatCircleLine(departure, destination);

  if (phase === "arrived") {
    const flown = path.length > 1 ? [departure, ...trackPoints(path), destination] : planned;
    return { route: flown, flown, aircraft: null };
  }

  if (phase === "preflight") {
    return { route: planned, flown: [], aircraft: null };
  }

  const latest = path.at(-1);

  if (latest === undefined) {
    return { route: planned, flown: [], aircraft: null };
  }

  const position: LatLngTuple = [latest.latitude, latest.longitude];
  const flown = [departure, ...trackPoints(path)];

  return {
    route: [...flown, ...greatCircleLine(position, destination).slice(1)],
    flown,
    aircraft: { position, track: latest.track ?? null },
  };
}
