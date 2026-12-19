import { useEffect, useRef, useState } from "react";
import type { Runway } from "~/features/runway/model/runway.model";
import { useApi } from "~/shared/api/useApi";

export function useAirportRunways(airportIds: string[]): ReadonlyMap<string, Runway[]> {
  const { runwayService } = useApi();
  const requested = useRef(new Set<string>());
  const [runways, setRunways] = useState<ReadonlyMap<string, Runway[]>>(new Map());
  const wanted = airportIds.join(",");

  useEffect(() => {
    for (const airportId of wanted.split(",")) {
      if (airportId === "" || requested.current.has(airportId)) continue;

      requested.current.add(airportId);
      runwayService
        .fetchAll(airportId)
        .then((result) => setRunways((current) => new Map(current).set(airportId, result)))
        .catch((error) => console.error("Cannot fetch the airport runways", error));
    }
  }, [runwayService, wanted]);

  return runways;
}
