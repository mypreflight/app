import type { Route } from ".react-router/types/app/routes/operations/operators/aircraft/+types/OperatorFleetRoute";
import React from "react";
import { useLoaderData } from "react-router";
import { FLEET_FILTERS } from "~/features/aircraft/model/calculation/fleetTable.calculation";
import { AircraftService } from "~/features/aircraft/service";
import { FleetListEmptyState } from "~/features/operator/components/Table/EmptyState/FleetListEmptyState";
import { FleetTable } from "~/features/operator/components/Table/FleetTable";
import { OperatorService } from "~/features/operator/service";
import { paramsOf, revalidatesBeyond } from "~/shared/lib/tableFilters";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const [aircraft, operator] = await Promise.all([
    new AircraftService().fetchAll(params.operatorId),
    new OperatorService().fetchById(params.operatorId),
  ]);

  return { aircraft, operator };
}

export const shouldRevalidate = revalidatesBeyond(paramsOf(FLEET_FILTERS));

export default function OperatorFleetRoute() {
  const { aircraft, operator } = useLoaderData<typeof clientLoader>();

  if (aircraft.length === 0) {
    return <FleetListEmptyState operatorId={operator.id} />;
  }

  return <FleetTable operator={operator} aircraft={aircraft} />;
}
