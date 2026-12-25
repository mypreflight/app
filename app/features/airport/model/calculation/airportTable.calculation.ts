import { DataQuality, type ListedAirport } from "~/features/airport/model/airport.model";
import { osmImportStateOf } from "~/features/airport/model/calculation/osmImport.calculation";
import { anyOfFilter, type TableFilter, textFilter } from "~/shared/lib/tableFilters";

const ANY_QUALITY = "";

export function opensOnBacklog(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(params);
  if (!next.has("quality")) next.set("quality", DataQuality.Low);

  return next;
}

export function isOnlyTheBacklog(qualities: string[]): boolean {
  return qualities.length === 1 && qualities[0] === DataQuality.Low;
}

export function qualityParam(qualities: string[]): string[] {
  return qualities.length === 0 ? [ANY_QUALITY] : qualities;
}

export function searchChanges(search: string, previous: string): Record<string, string[]> {
  if (search === "") return { search: [] };

  return previous === "" ? { search: [search], quality: [ANY_QUALITY] } : { search: [search] };
}

export const AIRPORT_FILTERS: TableFilter<ListedAirport>[] = [
  textFilter("search", ({ name, city, iataCode, icaoCode }) => [name, city.name, iataCode, icaoCode]),
  anyOfFilter("country", ({ country }) => [country.code]),
  anyOfFilter("quality", ({ dataQuality }) => [dataQuality]),
  anyOfFilter("import", (airport) => [osmImportStateOf(airport)]),
];
