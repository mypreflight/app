import type { Route } from ".react-router/types/app/routes/pilot/airports/+types/AirportLibraryRoute";
import React, { useState } from "react";
import { useLoaderData } from "react-router";
import { AdsbProvider } from "~/features/adsb/hooks/useAdsbData";
import { AirportLibrary } from "~/features/airport/components/Library/AirportLibrary";
import { useBetweenFlightsPlace, useCurrentFlightPlace } from "~/features/airport/hooks/useLibraryPlace";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { LibraryFlightRole, type LibraryPlace } from "~/features/airport/model/airportLibrary.model";
import { AirportService } from "~/features/airport/service";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import type { Flight } from "~/features/flight/model/flight.model";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

export async function clientLoader(_: Route.ClientLoaderArgs) {
  const airports = await new AirportService().fetchMarkers();
  return { airports };
}

const SETTLING: LibraryPlace = {
  anchor: null,
  locating: true,
  flight: null,
  flightRole: LibraryFlightRole.Current,
  loadingFlight: true,
  groundSince: null,
  skyTimezone: null,
};

type LibraryProps = {
  airports: AirportMarker[];
  query: string;
  onQueryChange: (query: string) => void;
};

type CurrentFlightLibraryProps = LibraryProps & {
  flight: Flight;
};

function CurrentFlightLibrary({ flight, ...library }: CurrentFlightLibraryProps) {
  return <AirportLibrary {...library} place={useCurrentFlightPlace(flight)} />;
}

function BetweenFlightsLibrary(library: LibraryProps) {
  return <AirportLibrary {...library} place={useBetweenFlightsPlace()} />;
}

export default function AirportLibraryRoute() {
  const { airports } = useLoaderData<typeof clientLoader>();
  const { currentFlight, loading } = useCurrentFlight();
  const [query, setQuery] = useState("");
  const library = { airports, query, onQueryChange: setQuery };
  usePageTitle("Airports library");

  return (
    <>
      <PageHeader title="Airports library" />
      {loading ? (
        <AirportLibrary {...library} place={SETTLING} />
      ) : currentFlight ? (
        <AdsbProvider>
          <CurrentFlightLibrary {...library} flight={currentFlight} />
        </AdsbProvider>
      ) : (
        <BetweenFlightsLibrary {...library} />
      )}
    </>
  );
}
