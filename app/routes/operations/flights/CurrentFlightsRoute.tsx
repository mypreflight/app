import React from "react";
import { FlightPhase } from "~/features/flight";
import { FlightListEmptyState } from "~/features/flight/components/Table/FlightListEmptyState";
import { FlightTable } from "~/features/flight/components/Table/FlightTable";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

export default function CurrentFlightsRoute() {
  usePageTitle("Current flights");

  return (
    <>
      <PageHeader title="Current flights" />
      <FlightTable
        phase={FlightPhase.Ongoing}
        emptyState={<FlightListEmptyState message="No flights are under way." />}
      />
    </>
  );
}
