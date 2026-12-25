import React from "react";
import { FlightPhase } from "~/features/flight";
import { PlanFlightActions } from "~/features/flight/components/PlanFlightActions";
import { FlightTable } from "~/features/flight/components/Table/FlightTable";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

export default function FlightsListRoute() {
  usePageTitle("Flight plans");

  return (
    <>
      <PageHeader title="Flight plans" actions={<PlanFlightActions />} />
      <FlightTable phase={FlightPhase.Upcoming} />
    </>
  );
}
