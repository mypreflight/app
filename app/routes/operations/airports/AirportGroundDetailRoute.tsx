import React from "react";
import { useAirportManagement } from "~/features/airport/components/Management/airportManagementContext";
import { GroundDetailPanel } from "~/features/ground-detail/components/GroundDetailPanel";

export default function AirportGroundDetailRoute() {
  const { airport, runways, terminals } = useAirportManagement();

  return <GroundDetailPanel key={airport.id} airport={airport} runways={runways} terminals={terminals} />;
}
