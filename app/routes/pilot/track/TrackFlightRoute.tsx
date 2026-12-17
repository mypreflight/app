import type { Route } from ".react-router/types/app/routes/pilot/track/+types/TrackFlightRoute";
import React, { useState } from "react";
import { AdsbProvider } from "~/features/adsb/hooks/useAdsbData";
import { FlightTrackingDashboard } from "~/features/flight/components/Dashboard/Tracking/FlightTrackingDashboard";
import { trackingGlobeEntryFlight } from "~/features/flight/components/Dashboard/Tracking/Map/globeEntry";
import { TrackedFlightProvider } from "~/features/flight/hooks/useTrackedFlight";
import { usePageTitle } from "~/shared/hooks/usePageTitle";

export default function TrackFlightRoute({ params }: Route.ComponentProps) {
  usePageTitle("Tracking");
  const [initialFlight] = useState(() => trackingGlobeEntryFlight(params.id));

  return (
    <TrackedFlightProvider readsGsxSettings initialFlight={initialFlight}>
      <AdsbProvider>
        <FlightTrackingDashboard flightId={params.id} viewSlug={params.view} tabSlug={params.tab} />
      </AdsbProvider>
    </TrackedFlightProvider>
  );
}
