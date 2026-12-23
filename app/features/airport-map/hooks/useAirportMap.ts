import { useEffect, useState } from "react";
import { loadAirportMap } from "~/features/airport-map/infra/loadAirportMap";
import type { AirportMap, AirportRecords } from "~/features/airport-map/model/airportMap.model";

type Loaded = {
  records: AirportRecords;
  map: AirportMap | null;
};

export function useAirportMap(airportId: string, records: AirportRecords): AirportMap | null {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let isCurrent = true;
    loadAirportMap(airportId, Promise.resolve(records)).then(
      (map) => {
        if (isCurrent) setLoaded({ records, map });
      },
      (error: unknown) => console.error("Cannot draw the airport map", error),
    );
    return () => {
      isCurrent = false;
    };
  }, [airportId, records]);

  return loaded?.records === records ? loaded.map : null;
}
