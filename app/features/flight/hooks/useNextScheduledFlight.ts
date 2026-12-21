import { useCallback, useEffect, useRef, useState } from "react";
import { useOnCurrentFlightChange } from "~/features/flight/hooks/useOnCurrentFlightChange";
import {
  type Flight,
  FlightListOrder,
  FlightListSort,
  FlightPhase,
  FlightStatus,
} from "~/features/flight/model/flight.model";
import { useApi } from "~/shared/api/useApi";

// A pilot holds few flights released to them at once; the first few by scheduled off-block are enough to skip
// one still being planned.
const UPCOMING_FLIGHTS_READ = 5;

type Response = {
  nextFlight: Flight | null;
  loading: boolean;
  failed: boolean;
  refresh: () => void;
};

// The pilot's earliest ready flight by scheduled off-block among the flights Operations released to them, in a
// rotation or not, leaving out the current flight.
export function useNextScheduledFlight(enabled: boolean, currentFlightId: string | null): Response {
  const { flightService } = useApi();
  const [nextFlight, setNextFlight] = useState<Flight | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [failed, setFailed] = useState(false);
  const pending = useRef<Promise<void> | null>(null);

  const load = useCallback(
    (silent = false) => {
      if (!enabled) {
        return Promise.resolve();
      }
      if (pending.current !== null) {
        return pending.current;
      }
      if (!silent) {
        setLoading(true);
      }
      pending.current = flightService
        .fetchAllFlights({
          captain: "me",
          phase: FlightPhase.Upcoming,
          sort: FlightListSort.ScheduledOffBlockTime,
          order: FlightListOrder.Ascending,
          limit: UPCOMING_FLIGHTS_READ,
        })
        .then(({ flights }) => {
          const next = flights.find((flight) => flight.status === FlightStatus.Ready && flight.id !== currentFlightId);
          setNextFlight(next ?? null);
          setFailed(false);
        })
        .catch((error) => {
          console.error("Cannot fetch the next scheduled flight", error);
          setNextFlight(null);
          setFailed(true);
        })
        .finally(() => {
          pending.current = null;
          setLoading(false);
        });

      return pending.current;
    },
    [enabled, flightService, currentFlightId],
  );

  useEffect(() => {
    load();
  }, [load]);

  const refresh = useCallback(() => {
    load(true);
  }, [load]);

  useOnCurrentFlightChange(refresh);

  return { nextFlight, loading, failed, refresh };
}
