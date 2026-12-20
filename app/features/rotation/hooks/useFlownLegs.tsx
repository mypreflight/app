import { useCallback, useEffect, useMemo, useState } from "react";
import { useOnCurrentFlightChange } from "~/features/flight/hooks/useOnCurrentFlightChange";
import type { ApiHistoryFlight } from "~/features/flight/model/flightHistory.model";
import type { FlownLegRecord, FlownLegs, FlownLegsStatus } from "~/features/rotation/model/rotationTimeline.model";
import { useApi } from "~/shared/api/useApi";

type FlownLegsState = {
  flown: FlownLegs;
  status: FlownLegsStatus;
};

function toRecord(flight: ApiHistoryFlight): FlownLegRecord {
  return {
    offBlock: flight.actualOffBlockTime === null ? null : new Date(flight.actualOffBlockTime),
    onBlock: flight.actualOnBlockTime === null ? null : new Date(flight.actualOnBlockTime),
    path: flight.path,
    operator: flight.operator,
  };
}

export function useFlownLegs(loaded: ApiHistoryFlight[] | null = null): FlownLegsState {
  const { flightService } = useApi();
  const [flights, setFlights] = useState<ApiHistoryFlight[]>(loaded ?? []);
  const [status, setStatus] = useState<FlownLegsStatus>(loaded === null ? "loading" : "ready");
  const [isLoaded] = useState(loaded !== null);

  const load = useCallback(() => {
    let cancelled = false;

    flightService
      .fetchMyHistory()
      .then((history) => {
        if (cancelled) return;
        setFlights(history);
        setStatus("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Cannot fetch the flights flown for rotations", error);
        setStatus("failed");
      });

    return () => {
      cancelled = true;
    };
  }, [flightService]);

  useEffect(() => {
    if (!isLoaded) {
      return load();
    }
  }, [load, isLoaded]);

  const reload = useCallback(() => {
    load();
  }, [load]);

  useOnCurrentFlightChange(reload);

  const flown = useMemo<FlownLegs>(() => new Map(flights.map((flight) => [flight.id, toRecord(flight)])), [flights]);

  return useMemo(() => ({ flown, status }), [flown, status]);
}
