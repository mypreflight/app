import { useCallback, useEffect, useRef, useState } from "react";
import type { Aircraft } from "~/features/aircraft/model/aircraft.model";
import type { AircraftHistoryStatus } from "~/features/aircraft/model/aircraftHistory.model";
import type { Airport } from "~/features/airport";
import { useApi } from "~/shared/api/useApi";

type FlownAircraftDetails = {
  aircraft: Aircraft | null;
  baseAirport: Airport | null;
  lastAirport: Airport | null;
  status: AircraftHistoryStatus;
  retry: () => void;
};

export function useFlownAircraftDetails(operatorId: string | null, aircraftId: string | null): FlownAircraftDetails {
  const { aircraftService, airportService } = useApi();
  const [aircraft, setAircraft] = useState<Aircraft | null>(null);
  const [baseAirport, setBaseAirport] = useState<Airport | null>(null);
  const [lastAirport, setLastAirport] = useState<Airport | null>(null);
  const [status, setStatus] = useState<AircraftHistoryStatus>("loading");
  const latestRequest = useRef(0);

  const load = useCallback(() => {
    if (operatorId === null || aircraftId === null) return;
    const request = latestRequest.current + 1;
    latestRequest.current = request;
    setStatus("loading");

    aircraftService
      .fetchById(operatorId, aircraftId)
      .then(async (found) => {
        const [base, last] = await Promise.all([
          found.baseAirport ? airportService.fetchById(found.baseAirport.id) : null,
          found.lastAirport ? airportService.fetchById(found.lastAirport.id) : null,
        ]);
        if (latestRequest.current !== request) return;
        setAircraft(found);
        setBaseAirport(base);
        setLastAirport(last);
        setStatus("ready");
      })
      .catch((error) => {
        if (latestRequest.current !== request) return;
        console.error("Failed to load the aircraft", error);
        setStatus("failed");
      });
  }, [aircraftService, airportService, operatorId, aircraftId]);

  useEffect(() => {
    load();
    return () => {
      latestRequest.current += 1;
    };
  }, [load]);

  return { aircraft, baseAirport, lastAirport, status, retry: load };
}
