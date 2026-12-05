import type { Route } from ".react-router/types/app/routes/operations/flights/+types/FlightRouteRoute";
import React from "react";
import { useLoaderData } from "react-router";
import { FlightService } from "~/features/flight/service";
import { RouteBriefingPanel } from "~/features/route/components/RouteBriefingPanel";
import { RouteBriefingProvider } from "~/features/route/hooks/useRouteBriefing";
import { usePageTitle } from "~/shared/hooks/usePageTitle";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const service = new FlightService();
  const [flight, loadsheets] = await Promise.all([service.fetchById(params.id), service.fetchLoadsheets(params.id)]);
  return { flight, loadsheets };
}

export default function FlightRouteRoute() {
  const { flight, loadsheets } = useLoaderData<typeof clientLoader>();
  usePageTitle(`Route ${flight.flightNumber}`);

  return (
    <RouteBriefingProvider flight={flight} loadsheets={loadsheets}>
      <RouteBriefingPanel
        flight={flight}
        alternatesHref={`/flights/${flight.id}/emergencies`}
        airportHref={(airportId) => `/airports/${airportId}`}
      />
    </RouteBriefingProvider>
  );
}
