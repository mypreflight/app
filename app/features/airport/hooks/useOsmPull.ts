import { useCallback, useEffect, useRef, useState } from "react";
import { type AirportOsmPullState, type OsmPullRun, OsmPullStatus } from "~/features/airport/model/airport.model";
import { useApi } from "~/shared/api/useApi";

const POLL_INTERVAL_MS = 3000;

export type OsmPull = {
  run: OsmPullRun | null;
  follow: (state: AirportOsmPullState) => void;
};

/**
 * Follows a background read of OpenStreetMap for one airport. Hand it a state the API answered: while that state
 * is pulling, the hook asks again every few seconds, and the first state that isn't goes to `onSettled`. A status
 * request that fails is asked again on the next tick, since the API may be restarting.
 */
export function useOsmPull(airportId: string, onSettled: (state: AirportOsmPullState) => void): OsmPull {
  const { airportService } = useApi();
  const [run, setRun] = useState<OsmPullRun | null>(null);
  const latestOnSettled = useRef(onSettled);
  latestOnSettled.current = onSettled;

  const follow = useCallback((state: AirportOsmPullState) => {
    if (state.status !== OsmPullStatus.Pulling) {
      setRun(null);
      latestOnSettled.current(state);
      return;
    }

    setRun((current) => ({
      startedAt: current?.startedAt ?? Date.now() - (state.elapsedSeconds ?? 0) * 1000,
      attempt: state.attempt ?? 1,
    }));
  }, []);

  useEffect(() => {
    if (run === null) {
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      try {
        const state = await airportService.fetchOpenStreetMapPull(airportId);
        if (active) {
          follow(state);
        }
      } catch {
        if (active) {
          setRun((current) => current && { ...current });
        }
      }
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [run, airportId, airportService, follow]);

  return { run, follow };
}
