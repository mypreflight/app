import { useCallback } from "react";
import { useAtisChoice } from "~/features/airport/hooks/useAtisChoice";
import type { AirportWeatherReport } from "~/features/airport/model/airport.model";
import type { AtisEnd } from "~/features/airport/model/atis.model";
import { useApi } from "~/shared/api/useApi";
import { useRefreshed } from "~/shared/hooks/useRefreshed";
import { MINUTE_MS } from "~/shared/lib/time";

/** The ATIS in force at an airport, read again every minute. */
export function useCurrentAtis(airportId: string, end: AtisEnd | null): AirportWeatherReport[] {
  const { airportService } = useApi();
  const read = useCallback(() => airportService.fetchWeather(airportId), [airportService, airportId]);
  const weather = useRefreshed(read, MINUTE_MS);

  return useAtisChoice(weather.status === "ready" ? { status: "ready", reports: weather.value } : weather, end).current;
}
