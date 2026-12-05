import { Continent } from "~/features/airport/model/airport.model";

const KNOWN_CONTINENTS = new Set<string>(Object.values(Continent));

export function toContinent(value: string | undefined): Continent | null {
  return value !== undefined && KNOWN_CONTINENTS.has(value) ? (value as Continent) : null;
}
