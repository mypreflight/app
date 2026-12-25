import type { ListedAirport } from "~/features/airport/model/airport.model";
import { searchAirports } from "~/features/airport/model/calculation/searchAirports.calculation";
import type { AirportFilters } from "~/features/airport/model/filterAirports.model";

export function isSearching(filters: AirportFilters): boolean {
  return filters.search.trim() !== "";
}

export function isFiltering(filters: AirportFilters): boolean {
  return isSearching(filters) || filters.qualities.length > 0 || filters.continent !== "" || filters.country !== "";
}

export function filterAirports<T extends ListedAirport>(airports: T[], filters: AirportFilters): T[] {
  const searching = isSearching(filters);
  const matched = searching ? searchAirports(airports, filters.search, airports.length) : airports;

  return matched.filter(
    (airport) =>
      (filters.continent === "" || airport.continent === filters.continent) &&
      (filters.country === "" || airport.country.code === filters.country) &&
      (searching || filters.qualities.length === 0 || filters.qualities.includes(airport.dataQuality)),
  );
}

export function sortAirports<T extends ListedAirport>(airports: T[]): T[] {
  return [...airports].sort(
    (left, right) => left.country.name.localeCompare(right.country.name) || left.iataCode.localeCompare(right.iataCode),
  );
}
