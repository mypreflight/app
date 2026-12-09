import { useEffect, useState } from "react";
import type { FlightCancellation } from "~/features/flight/model/cancellation.model";
import { useApi } from "~/shared/api/useApi";

export function useFlightCancellation(flightId: string, isCancelled: boolean): FlightCancellation | null {
  const { flightService } = useApi();
  const [cancellation, setCancellation] = useState<FlightCancellation | null>(null);

  useEffect(() => {
    setCancellation(null);
    if (!isCancelled) {
      return;
    }

    let stale = false;
    flightService.fetchCancellation(flightId).then(
      (loaded) => {
        if (!stale) {
          setCancellation(loaded);
        }
      },
      (err: unknown) => console.error("Cannot fetch why the flight was cancelled", err),
    );

    return () => {
      stale = true;
    };
  }, [flightService, flightId, isCancelled]);

  return cancellation;
}
