import type { Continent } from "~/features/airport/model/airport.model";
import type { CityRef } from "~/features/city/model/city.model";
import type { CountryRef } from "~/features/country/model/country.model";

export enum PostcardStatus {
  Pending = "pending",
  Ready = "ready",
  Failed = "failed",
}

export type CataloguePostcard = {
  id: string;
  city: CityRef;
  country: CountryRef;
  imageUrl: string | null;
  width: number | null;
  height: number | null;
  status: PostcardStatus;
  statusChangedAt: string | null;
  failureReason: string | null;
  heldBy: number;
};

export type PlacedPostcard = CataloguePostcard & {
  continent: Continent | null;
};

export type PostcardCatalogue = {
  postcards: CataloguePostcard[];
};

export type DrawMissingResult = {
  queued: number;
  cities: CityRef[];
};

export type RedrawOutcome = "replaced" | "already-drawing";

export type PostcardLandingAirport = {
  id: string;
  icaoCode: string;
  name: string;
  timezone: string;
};

export type PostcardLandingFlight = {
  id: string;
  flightNumber: string;
};

export type PostcardLanding = {
  landedAt: string;
  airport: PostcardLandingAirport;
  flight: PostcardLandingFlight;
};

export type MyPostcard = {
  id: string;
  city: CityRef;
  country: CountryRef;
  imageUrl: string | null;
  width: number | null;
  height: number | null;
  status: PostcardStatus;
  awardedAt: string;
  seenAt: string | null;
  visits: number;
  firstLanding: PostcardLanding | null;
  landings: PostcardLanding[];
};

export type CollectedPostcard = MyPostcard & { imageUrl: string };

export type MyPostcardCollection = {
  postcards: MyPostcard[];
  total: number;
};
