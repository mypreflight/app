import { useCallback, useEffect, useState } from "react";
import type { Flight } from "~/features/flight/model/flight.model";
import { useApi } from "~/shared/api/useApi";

type AircraftFlightsState = {
  flights: Flight[] | null;
  hasFailed: boolean;
  retry: () => void;
};

export function useAircraftFlights(aircraftId: string): AircraftFlightsState {
  const { flightService } = useApi();
  const [flights, setFlights] = useState<Flight[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const load = useCallback(() => {
    let isStale = false;
    setFlights(null);
    setHasFailed(false);
    flightService
      .fetchFlownBy(aircraftId)
      .then((loaded) => {
        if (!isStale) setFlights(loaded);
      })
      .catch((error: unknown) => {
        if (isStale) return;
        console.error("Failed to load the aircraft's flights", error);
        setHasFailed(true);
      });

    return () => {
      isStale = true;
    };
  }, [flightService, aircraftId]);

  useEffect(() => load(), [load]);

  return { flights, hasFailed, retry: load };
}
