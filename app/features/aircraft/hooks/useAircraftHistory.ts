import { useCallback, useEffect, useRef, useState } from "react";
import type { AircraftHistoryEntry, AircraftHistoryStatus } from "~/features/aircraft/model/aircraftHistory.model";
import { toAircraftHistoryEntry } from "~/features/aircraft/model/mapper/aircraftHistory.mapper";
import { useApi } from "~/shared/api/useApi";

type AircraftHistory = {
  entries: AircraftHistoryEntry[];
  status: AircraftHistoryStatus;
  retry: () => void;
};

export function useAircraftHistory(): AircraftHistory {
  const { aircraftService } = useApi();
  const [entries, setEntries] = useState<AircraftHistoryEntry[]>([]);
  const [status, setStatus] = useState<AircraftHistoryStatus>("loading");
  const latestRequest = useRef(0);

  const load = useCallback(() => {
    const request = latestRequest.current + 1;
    latestRequest.current = request;
    setStatus("loading");

    aircraftService
      .fetchMyAircraftHistory()
      .then((answer) => {
        if (latestRequest.current !== request) return;
        setEntries(answer.map(toAircraftHistoryEntry));
        setStatus("ready");
      })
      .catch((error) => {
        if (latestRequest.current !== request) return;
        console.error("Failed to load the aircraft history", error);
        setStatus("failed");
      });
  }, [aircraftService]);

  useEffect(() => {
    load();
    return () => {
      latestRequest.current += 1;
    };
  }, [load]);

  return { entries, status, retry: load };
}
