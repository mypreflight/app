import { useEffect, useState } from "react";
import type { AirportRecords } from "~/features/airport-map/model/airportMap.model";
import { useApi } from "~/shared/api/useApi";

type Loaded = {
  airportId: string;
  records: AirportRecords;
};

export function useAirportRecords(airportId: string): AirportRecords | null {
  const { runwayService, terminalService, parkingPositionService, gateService } = useApi();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let isCurrent = true;
    Promise.all([
      runwayService.fetchAll(airportId),
      terminalService.fetchAll(airportId),
      parkingPositionService.fetchAll(airportId),
      gateService.fetchAll(airportId),
    ]).then(
      ([runways, terminals, parkingPositions, gates]) => {
        if (isCurrent) setLoaded({ airportId, records: { runways, terminals, parkingPositions, gates } });
      },
      (error: unknown) => console.error("Cannot fetch the airport records", error),
    );
    return () => {
      isCurrent = false;
    };
  }, [airportId, runwayService, terminalService, parkingPositionService, gateService]);

  return loaded?.airportId === airportId ? loaded.records : null;
}
