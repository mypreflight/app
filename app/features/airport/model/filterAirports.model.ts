import type { Continent, DataQuality } from "~/features/airport/model/airport.model";

export type AirportFilters = {
  search: string;
  qualities: DataQuality[];
  continent: Continent | "";
  country: string;
};
