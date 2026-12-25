import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { AirportSearchResult } from "~/features/airport/model/airportLibrary.model";
import { keywordRank, matchesKeywords } from "~/shared/lib/keywordSearch";

function keywordsOf(airport: AirportMarker): string[] {
  return [airport.iataCode, airport.icaoCode, airport.name, airport.city.name];
}

export function searchAirports<T extends AirportMarker>(airports: T[], query: string, limit = 8): T[] {
  const normalized = query.trim().toLowerCase();
  if (normalized === "") {
    return [];
  }
  return airports
    .filter((airport) => matchesKeywords(keywordsOf(airport), normalized))
    .sort((a, b) => keywordRank(keywordsOf(a), normalized) - keywordRank(keywordsOf(b), normalized))
    .slice(0, limit);
}

export function matchAirports(airports: AirportMarker[], query: string, limit: number): AirportSearchResult {
  const matches = searchAirports(airports, query, airports.length);

  return { airports: matches.slice(0, limit), total: matches.length };
}
