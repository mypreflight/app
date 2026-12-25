import { useEffect, useState } from "react";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { usePublicApi } from "~/shared/api/usePublicApi";

const NO_AIRPORTS: AirportMarker[] = [];

export function useAirportMarkers(): AirportMarker[] | null {
  const { publicLiveMapService } = usePublicApi();
  const [airports, setAirports] = useState<AirportMarker[] | null>(null);

  useEffect(() => {
    let active = true;

    publicLiveMapService
      .fetchAirportMarkers()
      .then((markers) => {
        if (active) setAirports(markers);
      })
      .catch((error: unknown) => {
        console.error("Cannot read the airports", error);
        if (active) setAirports(NO_AIRPORTS);
      });

    return () => {
      active = false;
    };
  }, [publicLiveMapService]);

  return airports;
}
