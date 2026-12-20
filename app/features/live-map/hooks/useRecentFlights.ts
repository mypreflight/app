import { useEffect, useState } from "react";
import { type ApiRecentFlight, RECENT_POLL_MS } from "~/features/live-map/model/liveMap.model";
import { usePublicApi } from "~/shared/api/usePublicApi";

// Read while nobody is in the air, and again every minute while the tab is visible, so a flight its pilot hides
// leaves the list. A failed read keeps the last answer; with none, the panel shows its message alone.
export function useRecentFlights(enabled: boolean): ApiRecentFlight[] | null {
  const { publicLiveMapService } = usePublicApi();
  const [flights, setFlights] = useState<ApiRecentFlight[] | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let active = true;
    let timer: number | undefined;

    const read = async () => {
      window.clearTimeout(timer);

      try {
        const answer = await publicLiveMapService.fetchRecentFlights();
        if (active) setFlights(answer);
      } catch (error) {
        console.error("Cannot read the recent flights", error);
      }

      if (active && document.visibilityState === "visible") {
        timer = window.setTimeout(read, RECENT_POLL_MS);
      }
    };

    const resume = () => {
      if (document.visibilityState === "visible") {
        void read();
      } else {
        window.clearTimeout(timer);
      }
    };

    void read();
    document.addEventListener("visibilitychange", resume);

    return () => {
      active = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [enabled, publicLiveMapService]);

  return flights;
}
