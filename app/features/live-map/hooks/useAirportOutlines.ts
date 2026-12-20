import { useEffect, useState } from "react";
import type { Airport } from "~/features/airport/model/airport.model";
import { usePublicApi } from "~/shared/api/usePublicApi";

// Each airport's outline is read once, when it is first in view zoomed in, and kept for the visit. A failed read is
// tried again the next time the airport comes into view.
export function useAirportOutlines(airportIds: string[]): ReadonlyMap<string, Airport> {
  const { publicLiveMapService } = usePublicApi();
  const [outlines, setOutlines] = useState<ReadonlyMap<string, Airport>>(new Map());
  const [requested] = useState(() => new Set<string>());

  // An answer is kept even when the view has moved on before it arrived: the airport is marked as read, so dropping
  // it would leave the airport without its outline for the rest of the visit.
  useEffect(() => {
    for (const airportId of airportIds) {
      if (requested.has(airportId)) continue;
      requested.add(airportId);

      publicLiveMapService
        .fetchAirport(airportId)
        .then((airport) => setOutlines((current) => new Map(current).set(airportId, airport)))
        .catch((error: unknown) => {
          requested.delete(airportId);
          console.error("Cannot read the airport's outline", error);
        });
    }
  }, [airportIds, publicLiveMapService, requested]);

  return outlines;
}
