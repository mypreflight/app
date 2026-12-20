import { useEffect, useState } from "react";
import { type ApiLiveFeed, LIVE_POLL_MS, LiveFeedState } from "~/features/live-map/model/liveMap.model";
import { usePublicApi } from "~/shared/api/usePublicApi";

export type LiveFeedStatus = {
  feed: ApiLiveFeed | null;
  state: LiveFeedState;
};

export function useLiveFeed(): LiveFeedStatus {
  const { publicLiveMapService } = usePublicApi();
  const [status, setStatus] = useState<LiveFeedStatus>({ feed: null, state: LiveFeedState.Loading });

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    const poll = async () => {
      window.clearTimeout(timer);

      try {
        const flights = await publicLiveMapService.fetchLiveFlights();
        if (active) setStatus({ feed: { flights, receivedAt: Date.now() }, state: LiveFeedState.Ready });
      } catch (error) {
        console.error("Cannot read the live flights", error);
        if (active) setStatus((current) => ({ ...current, state: LiveFeedState.Unavailable }));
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
  }, [publicLiveMapService]);

  return status;
}
