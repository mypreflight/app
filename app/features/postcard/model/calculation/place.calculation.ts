import type { Country } from "~/features/country/model/country.model";
import { toContinent } from "~/features/postcard/model/mapper/place.mapper";
import type { CataloguePostcard, PlacedPostcard } from "~/features/postcard/model/postcard.model";

export function placePostcards(postcards: CataloguePostcard[], countries: Country[]): PlacedPostcard[] {
  const byCode = new Map(countries.map((country) => [country.code, country]));

  return postcards.map((postcard) => ({
    ...postcard,
    continent: toContinent(byCode.get(postcard.country.code)?.continent),
  }));
}
