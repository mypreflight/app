import { useEffect, useState } from "react";
import type { Flight, FlightPathElement } from "~/features/flight/model/flight.model";
import { useApi } from "~/shared/api/useApi";

type FetchedPath = {
  flightId: string;
  path: FlightPathElement[];
};

export type ArrivalPath = {
  path: FlightPathElement[];
  settled: boolean;
};

const NO_PATH: FlightPathElement[] = [];

// The path flown on the flight that brought the pilot here, empty when none was recorded or it can't be fetched. It
// isn't settled while it loads, so the globe waits for it rather than replay the arrival along a line it then swaps.
export function useArrivalPath(arrivedOn: Flight | null): ArrivalPath {
  const { flightService } = useApi();
  const [fetched, setFetched] = useState<FetchedPath | null>(null);
  const fetchId = arrivedOn?.hasFlightPath ? arrivedOn.id : null;

  useEffect(() => {
    if (fetchId === null) return;

    let cancelled = false;
    flightService
      .fetchFlightPath(fetchId)
      .then((path) => !cancelled && setFetched({ flightId: fetchId, path }))
      .catch((err) => {
        console.error("Cannot fetch the path flown into this airport", err);
        if (!cancelled) setFetched({ flightId: fetchId, path: NO_PATH });
      });

    return () => {
      cancelled = true;
    };
  }, [flightService, fetchId]);

  if (fetchId === null) {
    return { path: NO_PATH, settled: true };
  }

  return fetched?.flightId === fetchId ? { path: fetched.path, settled: true } : { path: NO_PATH, settled: false };
}
