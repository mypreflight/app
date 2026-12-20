import { useEffect } from "react";
import { useRevalidator } from "react-router";
import type { ManagedAirport } from "~/features/airport/model/airport.model";
import { OSM_IMPORT_WATCH_INTERVAL_MS } from "~/features/airport/model/osmImport.model";
import { useApi } from "~/shared/api/useApi";

export function useOsmImportWatch(airport: ManagedAirport) {
  const { airportService } = useApi();
  const { revalidate } = useRevalidator();
  const { id, awaitsOsmUpdate } = airport;
  const failedAt = airport.osmUpdateFailure?.failedAt ?? null;

  useEffect(() => {
    if (!awaitsOsmUpdate) {
      return;
    }

    let watching = true;
    const timer = window.setInterval(async () => {
      const latest = await airportService.fetchById(id).catch(() => null);
      if (latest === null || !watching) {
        return;
      }

      const latestFailedAt = latest.osmUpdateFailure?.failedAt ?? null;
      if (latest.awaitsOsmUpdate !== awaitsOsmUpdate || latestFailedAt !== failedAt) {
        watching = false;
        window.clearInterval(timer);
        revalidate();
      }
    }, OSM_IMPORT_WATCH_INTERVAL_MS);

    return () => {
      watching = false;
      window.clearInterval(timer);
    };
  }, [airportService, id, awaitsOsmUpdate, failedAt, revalidate]);
}
