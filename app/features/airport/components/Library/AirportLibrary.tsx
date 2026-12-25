import React from "react";
import { AirportMatchesSection } from "~/features/airport/components/Library/AirportMatchesSection";
import { FlightAirportsSection } from "~/features/airport/components/Library/FlightAirportsSection";
import { LibrarySearchBand } from "~/features/airport/components/Library/LibrarySearchBand";
import { NearestAirportsSection } from "~/features/airport/components/Library/NearestAirportsSection";
import { PinnedAirportsSection } from "~/features/airport/components/Library/PinnedAirportsSection";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { LibraryPlace } from "~/features/airport/model/airportLibrary.model";

type Props = {
  airports: AirportMarker[];
  place: LibraryPlace;
  query: string;
  onQueryChange: (query: string) => void;
};

function FlightAirportsLoader() {
  return (
    <div aria-hidden={true} className="grid grid-cols-1 gap-4 @5xl:grid-cols-2">
      <div className="h-66 animate-pulse rounded-2xl border border-gray-200 bg-gray-50 motion-reduce:animate-none dark:border-gray-800 dark:bg-gray-900" />
      <div className="h-66 animate-pulse rounded-2xl border border-gray-200 bg-gray-50 motion-reduce:animate-none dark:border-gray-800 dark:bg-gray-900" />
    </div>
  );
}

export function AirportLibrary({ airports, place, query, onQueryChange }: Props) {
  const searching = query.trim() !== "";

  return (
    <div className="@container mx-auto flex w-full max-w-6xl flex-col gap-10 pb-12">
      <LibrarySearchBand
        query={query}
        onQueryChange={onQueryChange}
        total={airports.length}
        skyTimezone={place.skyTimezone}
      />
      {searching ? (
        <AirportMatchesSection airports={airports} query={query} anchor={place.anchor} />
      ) : (
        <>
          {place.loadingFlight ? (
            <FlightAirportsLoader />
          ) : (
            place.flight && (
              <FlightAirportsSection
                flight={place.flight}
                role={place.flightRole}
                anchor={place.anchor}
                groundSince={place.groundSince}
              />
            )
          )}
          <PinnedAirportsSection airports={airports} />
          <NearestAirportsSection anchor={place.anchor} locating={place.locating} />
        </>
      )}
    </div>
  );
}
