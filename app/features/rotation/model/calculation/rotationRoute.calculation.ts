import type { LatLngTuple } from "leaflet";
import type { AirportMarker } from "~/features/airport";
import { airportRoute } from "~/features/flight/model/calculation/flightMapBounds.calculation";
import type { RouteTrack } from "~/features/rotation/model/rotationRoute.model";
import type { TimedLeg } from "~/features/rotation/model/rotationTimeline.model";
import { distanceInNauticalMiles } from "~/shared/lib/greatCircle";

type AirportsById = ReadonlyMap<string, AirportMarker>;

function legAirports(leg: TimedLeg, airports: AirportsById): [AirportMarker, AirportMarker] | null {
  const departure = airports.get(leg.leg.departure.id);
  const arrival = airports.get(leg.leg.arrival.id);

  return departure === undefined || arrival === undefined ? null : [departure, arrival];
}

export function routeTracks(legs: TimedLeg[], airports: AirportsById): RouteTrack[] {
  return legs.flatMap((leg): RouteTrack[] => {
    if (leg.path !== null && leg.path.length >= 2) {
      return [{ legId: leg.leg.id, kind: "flown", path: leg.path }];
    }

    const ends = legAirports(leg, airports);

    return ends === null ? [] : [{ legId: leg.leg.id, kind: "planned", path: airportRoute(ends[0], ends[1]) }];
  });
}

export function routeAirports(legs: TimedLeg[], airports: AirportsById): AirportMarker[] {
  const collected = new Map<string, AirportMarker>();

  for (const leg of legs) {
    for (const airport of legAirports(leg, airports) ?? []) {
      collected.set(airport.id, airport);
    }
  }

  return [...collected.values()];
}

export function routePoints(tracks: RouteTrack[]): LatLngTuple[] {
  return tracks.flatMap((track) => track.path);
}

export function rotationDistanceNm(legs: TimedLeg[], airports: AirportsById): number | null {
  const flying = legs.filter((leg) => leg.stage !== "cancelled").map((leg) => legAirports(leg, airports));

  if (flying.length === 0 || flying.some((ends) => ends === null)) {
    return null;
  }

  return Math.round(
    flying.reduce(
      (total, ends) => (ends === null ? total : total + distanceInNauticalMiles(ends[0].location, ends[1].location)),
      0,
    ),
  );
}
