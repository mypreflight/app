import { useCallback, useMemo } from "react";
import { useAirportClosures } from "~/features/airport/hooks/useAirportClosures";
import { useAtisChoice } from "~/features/airport/hooks/useAtisChoice";
import type { ReportedClosures } from "~/features/airport/model/closure.model";
import { toReportedClosures } from "~/features/airport/model/mapper/reportedClosures.mapper";
import { useApi } from "~/shared/api/useApi";
import { useRefreshed } from "~/shared/hooks/useRefreshed";
import { MINUTE_MS } from "~/shared/lib/time";

/** Everything closed at an airport, for a map whose page reads neither its ATIS nor its NOTAMs. */
export function useReportedClosures(airportId: string): ReportedClosures {
  const { airportService } = useApi();
  const readWeather = useCallback(() => airportService.fetchWeather(airportId), [airportService, airportId]);
  const weather = useRefreshed(readWeather, MINUTE_MS);
  const notams = useAirportClosures(airportId);
  const { reports } = useAtisChoice(
    weather.status === "ready" ? { status: "ready", reports: weather.value } : weather,
    null,
  );

  return useMemo(() => toReportedClosures(reports, notams), [reports, notams]);
}
