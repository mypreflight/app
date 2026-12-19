import { useCallback, useEffect, useRef, useState } from "react";
import type { Aircraft } from "~/features/aircraft/model/aircraft.model";
import type { AircraftHistoryStatus } from "~/features/aircraft/model/aircraftHistory.model";
import { useApi } from "~/shared/api/useApi";

type FlownAircraftDetails = {
  aircraft: Aircraft | null;
  status: AircraftHistoryStatus;
  retry: () => void;
};

export function useFlownAircraftDetails(operatorId: string | null, aircraftId: string | null): FlownAircraftDetails {
  const { aircraftService } = useApi();
  const [aircraft, setAircraft] = useState<Aircraft | null>(null);
  const [status, setStatus] = useState<AircraftHistoryStatus>("loading");
  const latestRequest = useRef(0);

  const load = useCallback(() => {
    if (operatorId === null || aircraftId === null) return;
    const request = latestRequest.current + 1;
    latestRequest.current = request;
    setStatus("loading");

    aircraftService
      .fetchById(operatorId, aircraftId)
      .then((found) => {
        if (latestRequest.current !== request) return;
        setAircraft(found);
        setStatus("ready");
      })
      .catch((error) => {
        if (latestRequest.current !== request) return;
        console.error("Failed to load the aircraft", error);
        setStatus("failed");
      });
  }, [aircraftService, operatorId, aircraftId]);

  useEffect(() => {
    load();
    return () => {
      latestRequest.current += 1;
    };
  }, [load]);

  return { aircraft, status, retry: load };
}
