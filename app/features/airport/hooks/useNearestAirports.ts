import { useEffect, useState } from "react";
import { anchorsDiffer } from "~/features/airport/model/calculation/nearestAnchor.calculation";
import type { NearestAirport, NearestAnchor } from "~/features/airport/model/nearestAirport.model";
import { useApi } from "~/shared/api/useApi";

type NearestAirports = {
  airports: NearestAirport[];
  measuredFrom: NearestAnchor | null;
  loading: boolean;
  failed: boolean;
};

type Answer = {
  anchor: NearestAnchor;
  airports: NearestAirport[];
  failed: boolean;
};

export function useNearestAirports(anchor: NearestAnchor | null): NearestAirports {
  const { airportService } = useApi();
  const [requested, setRequested] = useState<NearestAnchor | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    if (!anchor) return;
    setRequested((current) => (current !== null && !anchorsDiffer(current, anchor) ? current : anchor));
  }, [anchor]);

  useEffect(() => {
    if (!requested) return;

    let cancelled = false;
    airportService
      .fetchNearest(requested.point)
      .then((airports) => !cancelled && setAnswer({ anchor: requested, airports, failed: false }))
      .catch((error) => {
        console.error("Cannot fetch the nearest airports", error);
        if (!cancelled) setAnswer({ anchor: requested, airports: [], failed: true });
      });

    return () => {
      cancelled = true;
    };
  }, [airportService, requested]);

  return {
    airports: answer?.airports ?? [],
    measuredFrom: answer?.anchor ?? null,
    loading: anchor !== null && answer === null,
    failed: answer?.failed ?? false,
  };
}
