import { useEffect, useRef, useState } from "react";
import { useApi } from "~/shared/api/useApi";

export function useStandCounts(airportIds: string[]): ReadonlyMap<string, number> {
  const { parkingPositionService } = useApi();
  const requested = useRef(new Set<string>());
  const [counts, setCounts] = useState<ReadonlyMap<string, number>>(new Map());
  const wanted = airportIds.join(",");

  useEffect(() => {
    for (const airportId of wanted.split(",")) {
      if (airportId === "" || requested.current.has(airportId)) continue;

      requested.current.add(airportId);
      parkingPositionService
        .fetchAllCached(airportId)
        .then((stands) => setCounts((current) => new Map(current).set(airportId, stands.length)))
        .catch((error) => console.error("Cannot fetch the airport stands", error));
    }
  }, [parkingPositionService, wanted]);

  return counts;
}
