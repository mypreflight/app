import type { Continent, DataQuality } from "~/features/airport/model/airport.model";

export type QualitySummary = {
  quality: DataQuality;
  count: number;
};

export type AirportContinentSummary = {
  continent: Continent;
  count: number;
  lowCount: number;
};
