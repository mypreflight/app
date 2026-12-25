import React from "react";
import { AirportOutlineAvatar } from "~/features/airport/components/Airport/AirportOutlineAvatar";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { AdvancedSelectOption } from "~/shared/ui/Form/AdvancedSelect/AdvancedSelect";

export function airportSelectOptions(airports: AirportMarker[]): AdvancedSelectOption[] {
  return airports.map((airport) => ({
    value: airport.id,
    keywords: [airport.iataCode, airport.icaoCode, airport.city.name, airport.name],
    avatar: <AirportOutlineAvatar airportId={airport.id} />,
    title: airport.name,
    subtitle: `${airport.city.name}, ${airport.country.name}`,
    selectedSubtitle: (
      <>
        IATA: <span className="font-semibold">{airport.iataCode}</span>, ICAO:{" "}
        <span className="font-semibold">{airport.icaoCode}</span>
      </>
    ),
  }));
}
