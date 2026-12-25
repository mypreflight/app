import React from "react";
import type { ListedAirport } from "~/features/airport/model/airport.model";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";

type Props = {
  airport: Pick<ListedAirport, "city" | "country">;
};

export function AirportPlaceCell({ airport: { city, country } }: Props) {
  return (
    <span className="block min-w-0">
      <span className="block truncate text-gray-900 dark:text-white">{city.name}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-xs/4 text-gray-500 dark:text-gray-400">
        <CountryFlag code={country.code} name={country.name} />
        <span className="truncate">{country.name}</span>
      </span>
    </span>
  );
}
