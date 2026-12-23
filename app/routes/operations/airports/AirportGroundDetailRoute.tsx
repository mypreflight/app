import React from "react";
import { useAirportManagement } from "~/features/airport/components/Management/airportManagementContext";
import { GroundDetailPanel } from "~/features/ground-detail/components/GroundDetailPanel";

export default function AirportGroundDetailRoute() {
  const { airport, runways, terminals, importsApplied } = useAirportManagement();

  return (
    <GroundDetailPanel
      key={`${airport.id}:${importsApplied}`}
      airport={airport}
      runways={runways}
      terminals={terminals}
    />
  );
}
