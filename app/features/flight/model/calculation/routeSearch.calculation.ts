import type { MapAirport, RoutePlaces } from "~/features/flight/model/routeSearch.model";
import { fixName } from "~/features/route/model/mapper/fixName.mapper";
import type { OceanicTrack, PlannedRouteFix } from "~/features/route/model/route.model";

const MOST_OF_A_KIND = 5;

function plain(text: string): string {
  return text.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function startsWith(texts: string[], wanted: string): boolean {
  return texts.some((text) => plain(text).startsWith(wanted));
}

/** The airports, waypoints of the route and oceanic tracks that answer to the text; none for an empty one. */
export function findOnRoute(
  airports: MapAirport[],
  fixes: PlannedRouteFix[],
  tracks: OceanicTrack[],
  query: string,
): RoutePlaces {
  const wanted = plain(query);
  if (wanted === "") {
    return { airports: [], fixes: [], tracks: [] };
  }

  const isCode = ({ icaoCode, iataCode }: MapAirport) => icaoCode === wanted || iataCode === wanted;
  const named = airports.filter(({ icaoCode, iataCode, name, city }) =>
    startsWith([icaoCode, iataCode, name, city.name], wanted),
  );

  return {
    airports: named.sort((a, b) => Number(isCode(b)) - Number(isCode(a))).slice(0, MOST_OF_A_KIND),
    fixes: fixes.filter(({ ident }) => startsWith([ident, fixName(ident)], wanted)).slice(0, MOST_OF_A_KIND),
    tracks: tracks.filter(({ identifier }) => plain(identifier) === wanted),
  };
}
