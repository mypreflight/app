import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { OceanicTrack, PlannedRouteFix } from "~/features/route/model/route.model";

/** Enough of an airport to name it, place it on the map and open its window. */
export type MapAirport = Pick<AirportMarker, "id" | "icaoCode" | "iataCode" | "name" | "city" | "country" | "location">;

export type RoutePlaces = {
  airports: MapAirport[];
  fixes: PlannedRouteFix[];
  tracks: OceanicTrack[];
};
