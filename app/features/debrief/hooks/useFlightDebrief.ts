import { useCallback, useEffect, useMemo, useState } from "react";
import { debriefFlight } from "~/features/debrief/model/calculation/debrief.calculation";
import type { FlightDebrief, ProfileRecording } from "~/features/debrief/model/debrief.model";
import { type GroundDetail, NO_GROUND_DETAIL } from "~/features/ground-detail/model/groundDetail.model";
import { PublicGroundDetailService } from "~/features/ground-detail/service";
import type { Runway } from "~/features/runway/model/runway.model";
import { useApi } from "~/shared/api/useApi";

const REFRESH_MS = 30_000;

type Loaded = {
  flightId: string;
  recording: ProfileRecording;
  departureRunways: Runway[];
  landingRunways: Runway[];
  departureGround: GroundDetail;
  landingGround: GroundDetail;
};

function fetchGround(airportId: string): Promise<GroundDetail> {
  return new PublicGroundDetailService().fetchMap(airportId).catch((error) => {
    console.error("Cannot fetch the airport ground", error);
    return NO_GROUND_DETAIL;
  });
}

type Options = {
  flightId: string;
  departureAirportId: string;
  landingAirportId: string;
  isEnabled: boolean;
  isStillRecording: boolean;
};

type Return = {
  debrief: FlightDebrief | null;
  loadFailed: boolean;
  retry: () => void;
};

export function useFlightDebrief({
  flightId,
  departureAirportId,
  landingAirportId,
  isEnabled,
  isStillRecording,
}: Options): Return {
  const { debriefService, runwayService } = useApi();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt loads everything again
  useEffect(() => {
    if (!isEnabled) {
      return;
    }

    let cancelled = false;
    setLoadFailed(false);

    const load = () =>
      Promise.all([
        debriefService.fetchRecording(flightId),
        runwayService.fetchAll(departureAirportId),
        runwayService.fetchAll(landingAirportId),
        fetchGround(departureAirportId),
        fetchGround(landingAirportId),
      ]).then(([recording, departureRunways, landingRunways, departureGround, landingGround]) => {
        if (!cancelled) {
          setLoaded((current) =>
            current?.flightId === flightId && current.recording.moments.length === recording.moments.length
              ? current
              : { flightId, recording, departureRunways, landingRunways, departureGround, landingGround },
          );
        }
      });

    load().catch((error) => {
      console.error("Failed to load the debrief", error);
      if (!cancelled) setLoadFailed(true);
    });

    const timer = isStillRecording
      ? window.setInterval(() => {
          load().catch((error) => console.error("Failed to refresh the debrief", error));
        }, REFRESH_MS)
      : undefined;

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [
    debriefService,
    runwayService,
    flightId,
    departureAirportId,
    landingAirportId,
    isEnabled,
    isStillRecording,
    attempt,
  ]);

  const debrief = useMemo(
    () =>
      loaded === null || loaded.flightId !== flightId
        ? null
        : debriefFlight(
            loaded.recording,
            loaded.departureRunways,
            loaded.landingRunways,
            loaded.departureGround,
            loaded.landingGround,
          ),
    [loaded, flightId],
  );

  return {
    debrief,
    loadFailed: loadFailed && debrief === null,
    retry: useCallback(() => setAttempt((n) => n + 1), []),
  };
}
