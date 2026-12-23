import { useEffect, useState } from "react";
import { loadAirportMap } from "~/features/airport-map/infra/loadAirportMap";
import type { AirportMap, AirportRecords } from "~/features/airport-map/model/airportMap.model";

type Loaded = {
  airportId: string;
  map: AirportMap | null;
};

export function useAirportMap(
  airportId: string,
  { runways, terminals, parkingPositions, gates }: AirportRecords,
  needsTaxiways = false,
): AirportMap | null {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let isCurrent = true;
    loadAirportMap(airportId, Promise.resolve({ runways, terminals, parkingPositions, gates }), needsTaxiways).then(
      (map) => {
        if (isCurrent) setLoaded({ airportId, map });
      },
      (error: unknown) => console.error("Cannot draw the airport map", error),
    );
    return () => {
      isCurrent = false;
    };
  }, [airportId, runways, terminals, parkingPositions, gates, needsTaxiways]);

  return loaded?.airportId === airportId ? loaded.map : null;
}
