import { useEffect, useState } from "react";
import type { FlightCrewState } from "~/features/flight/model/crewRoster.model";
import { useApi } from "~/shared/api/useApi";

export function useFlightCrew(flightId: string): FlightCrewState {
  const { flightService } = useApi();
  const [crew, setCrew] = useState<FlightCrewState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    setCrew({ status: "loading" });

    flightService.fetchCrewByFlightId(flightId).then(
      (members) => {
        if (!cancelled) {
          setCrew({ status: "ready", members });
        }
      },
      (err: unknown) => {
        console.error("Cannot fetch flight crew", err);
        if (!cancelled) {
          setCrew({ status: "failed" });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [flightService, flightId]);

  return crew;
}
