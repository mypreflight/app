import { useEffect, useState } from "react";
import { useAirportRecords } from "~/features/airport/hooks/useAirportRecords";
import { loadAirportMap } from "~/features/airport-map/infra/loadAirportMap";
import type { AirportMap, AirportRecords } from "~/features/airport-map/model/airportMap.model";

export type AirportGround = {
  records: AirportRecords;
  /** Null where nobody has imported the airport's ground. */
  map: AirportMap | null;
};

/** An airport's records and its ground, taxiways included, for a page that both draws and measures them. */
export function useAirportGround(airportId: string): AirportGround | null {
  const records = useAirportRecords(airportId);
  const [ground, setGround] = useState<AirportGround | null>(null);

  useEffect(() => {
    if (records === null) return;

    let isCurrent = true;
    loadAirportMap(airportId, Promise.resolve(records), true).then(
      (map) => {
        if (isCurrent) setGround({ records, map });
      },
      (error: unknown) => {
        console.error("Cannot draw the airport map", error);
        if (isCurrent) setGround({ records, map: null });
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [airportId, records]);

  return ground?.records === records ? ground : null;
}
