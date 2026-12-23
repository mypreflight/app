import type { Route } from ".react-router/types/app/routes/operations/airports/+types/AirportHistoryRoute";
import React from "react";
import { useLoaderData, useRevalidator } from "react-router";
import { AirportDataHistory } from "~/features/airport/components/History/AirportDataHistory";
import type { AirportDataChange } from "~/features/airport/model/dataChange.model";
import { AirportService } from "~/features/airport/service";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  return new AirportService().fetchDataChanges(params.id).catch((): AirportDataChange[] | null => null);
}

export default function AirportHistoryRoute() {
  const changes = useLoaderData<typeof clientLoader>();
  const { revalidate } = useRevalidator();

  return <AirportDataHistory changes={changes} onRetry={revalidate} />;
}
