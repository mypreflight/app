import React, { useEffect, useMemo, useState } from "react";
import { AirportOutlineAvatar } from "~/features/airport/components/Airport/AirportOutlineAvatar";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { useApi } from "~/shared/api/useApi";
import type { FilterOption } from "~/shared/ui/DataTable/dataTable.model";

const NO_AIRPORTS: AirportMarker[] = [];

export function useAirportOptions(): FilterOption[] {
  const { airportService } = useApi();
  const [airports, setAirports] = useState(NO_AIRPORTS);

  useEffect(() => {
    let isStale = false;
    airportService
      .fetchMarkers()
      .then((loaded) => {
        if (!isStale) setAirports(loaded);
      })
      .catch((error: unknown) => console.error("Failed to load the airports to filter by", error));

    return () => {
      isStale = true;
    };
  }, [airportService]);

  return useMemo(
    () =>
      airports
        .toSorted((a, b) => a.city.name.localeCompare(b.city.name))
        .map(({ id, iataCode, icaoCode, name, city }) => ({
          value: id,
          label: `${iataCode} ${city.name}`,
          shortLabel: iataCode,
          detail: name,
          keywords: [icaoCode, city.name],
          lead: <AirportOutlineAvatar airportId={id} />,
        })),
    [airports],
  );
}
