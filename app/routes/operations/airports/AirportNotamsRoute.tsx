import React from "react";
import { useAirportManagement } from "~/features/airport/components/Management/airportManagementContext";
import { useAirportClosures } from "~/features/airport/hooks/useAirportClosures";
import { NotamsPanel } from "~/features/notam/components/NotamsPanel";

export default function AirportNotamsRoute() {
  const { airport, notams, isFiltered, clearFilter } = useAirportManagement();
  const closures = useAirportClosures(airport.id);

  return (
    <NotamsPanel
      icaoCode={airport.icaoCode}
      notams={notams}
      comesWithFlightPlans={closures.status === "ready" && closures.value.checkedAt === null}
      isFiltered={isFiltered}
      clearFilter={clearFilter}
    />
  );
}
