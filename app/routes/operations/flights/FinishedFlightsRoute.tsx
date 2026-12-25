import React from "react";
import { FlightPhase } from "~/features/flight";
import { FlightListEmptyState } from "~/features/flight/components/Table/FlightListEmptyState";
import { FlightTable } from "~/features/flight/components/Table/FlightTable";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

export default function FinishedFlightsRoute() {
  usePageTitle("Flight history");

  return (
    <>
      <PageHeader title="Flight history" />
      <FlightTable
        phase={FlightPhase.Finished}
        emptyState={<FlightListEmptyState message="No finished flights found." />}
      />
    </>
  );
}
