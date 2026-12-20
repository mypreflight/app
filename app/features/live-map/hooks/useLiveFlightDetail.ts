import { useEffect, useState } from "react";
import type { Flight, FlightPathElement } from "~/features/flight";
import { LIVE_POLL_MS, type LiveFlightDetail, LiveFlightDetailState } from "~/features/live-map/model/liveMap.model";
import { isNotFound } from "~/shared/api/api.service";
import { usePublicApi } from "~/shared/api/usePublicApi";

type FlightAnswer = {
  flightId: string;
  state: LiveFlightDetailState;
  flight: Flight | null;
};

type PathAnswer = {
  flightId: string;
  path: FlightPathElement[];
};

const NO_PATH: FlightPathElement[] = [];

export function useLiveFlightDetail(flightId: string | null, isLive: boolean): LiveFlightDetail | null {
  const { publicFlightService, adsbService } = usePublicApi();
  const [flightAnswer, setFlightAnswer] = useState<FlightAnswer | null>(null);
  const [pathAnswer, setPathAnswer] = useState<PathAnswer | null>(null);

  useEffect(() => {
    if (flightId === null) return;

    let active = true;
    let timer: number | undefined;

    const load = async () => {
      try {
        const flight = await publicFlightService.fetchById(flightId);
        if (active) setFlightAnswer({ flightId, state: LiveFlightDetailState.Loaded, flight });
      } catch (error) {
        if (!active) return;
        if (isNotFound(error)) {
          setFlightAnswer({ flightId, state: LiveFlightDetailState.Gone, flight: null });
          return;
        }
        console.error("Cannot read the selected flight", error);
        setFlightAnswer({ flightId, state: LiveFlightDetailState.Failed, flight: null });
        if (isLive) timer = window.setTimeout(load, LIVE_POLL_MS);
      }
    };

    void load();

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [flightId, isLive, publicFlightService]);

  useEffect(() => {
    if (flightId === null || !isLive) return;

    let active = true;
    let timer: number | undefined;

    const poll = async () => {
      window.clearTimeout(timer);

      try {
        const path = await adsbService.getLiveTrack(flightId);
        if (active) setPathAnswer({ flightId, path });
      } catch (error) {
        if (!active) return;
        if (isNotFound(error)) {
          setPathAnswer({ flightId, path: NO_PATH });
          return;
        }
        console.error("Cannot read the selected flight's track", error);
      }

      if (active && document.visibilityState === "visible") {
        timer = window.setTimeout(poll, LIVE_POLL_MS);
      }
    };

    const resume = () => {
      if (document.visibilityState === "visible") {
        void poll();
      } else {
        window.clearTimeout(timer);
      }
    };

    void poll();
    document.addEventListener("visibilitychange", resume);

    return () => {
      active = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [flightId, isLive, adsbService]);

  if (flightId === null) return null;

  const answered = flightAnswer?.flightId === flightId ? flightAnswer : null;
  const state = answered?.state ?? LiveFlightDetailState.Loading;

  return {
    state,
    flight: answered?.flight ?? null,
    path: pathAnswer?.flightId === flightId && state !== LiveFlightDetailState.Gone ? pathAnswer.path : NO_PATH,
  };
}
