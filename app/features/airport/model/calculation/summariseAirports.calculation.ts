import { type Continent, DataQuality, type ListedAirport } from "~/features/airport/model/airport.model";
import type { AirportContinentSummary, QualitySummary } from "~/features/airport/model/summariseAirports.model";

export function summariseQualities(airports: ListedAirport[]): QualitySummary[] {
  return [DataQuality.Low, DataQuality.High, DataQuality.Flagship].map((quality) => ({
    quality,
    count: airports.filter((airport) => airport.dataQuality === quality).length,
  }));
}

export function summariseContinents(airports: ListedAirport[], continents: Continent[]): AirportContinentSummary[] {
  return continents.map((continent) => {
    const held = airports.filter((airport) => airport.continent === continent);

    return {
      continent,
      count: held.length,
      lowCount: held.filter((airport) => airport.dataQuality === DataQuality.Low).length,
    };
  });
}
