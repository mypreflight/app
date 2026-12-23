import { useCallback } from "react";
import type { AirportClosures } from "~/features/airport/model/closure.model";
import { useApi } from "~/shared/api/useApi";
import { useRefreshed } from "~/shared/hooks/useRefreshed";
import { MINUTE_MS } from "~/shared/lib/time";
import type { Refreshed } from "~/shared/models/refreshed";

/** What the airport's NOTAMs close now, asked again every minute because many close only for some hours. */
export function useAirportClosures(airportId: string): Refreshed<AirportClosures> {
  const { airportService } = useApi();
  const read = useCallback(() => airportService.fetchClosures(airportId), [airportService, airportId]);

  return useRefreshed(read, MINUTE_MS);
}
