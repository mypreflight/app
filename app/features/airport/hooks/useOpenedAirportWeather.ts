import { useEffect, useState } from "react";
import type { AirportWeather } from "~/features/airport/hooks/useAirportWeather";
import type { AirportWeatherReport } from "~/features/airport/model/airport.model";
import { useApi } from "~/shared/api/useApi";
import { MINUTE_MS } from "~/shared/lib/time";

type ReadWeather = {
  airportId: string;
  reports: AirportWeatherReport[];
};

/**
 * The weather of the airport someone has open: what the API held when it was opened, then brought up to date, again
 * every minute while the page is seen. The API asks its sources at most every 5 minutes.
 */
export function useOpenedAirportWeather(airportId: string, stored: AirportWeatherReport[] | null): AirportWeather {
  const { airportService } = useApi();
  const [latest, setLatest] = useState<ReadWeather | null>(null);

  useEffect(() => {
    let isLeft = false;
    const read = async () => {
      if (document.visibilityState !== "visible") return;
      await airportService.bringWeatherUpToDate(airportId);
      const reports = await airportService.fetchWeather(airportId).catch(() => null);
      if (!isLeft && reports !== null) setLatest({ airportId, reports });
    };
    read();
    const timer = window.setInterval(read, MINUTE_MS);
    document.addEventListener("visibilitychange", read);

    return () => {
      isLeft = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [airportService, airportId]);

  const reports = latest?.airportId === airportId ? latest.reports : stored;

  return reports === null ? { status: "failed" } : { status: "ready", reports };
}
