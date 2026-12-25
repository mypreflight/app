import React from "react";
import { CrewAvatar, EmptyCrewAvatar } from "~/features/flight/components/Crew/CrewAvatar";
import type { Flight } from "~/features/flight/model/flight.model";

type Props = {
  flight: Flight;
};

export function FlightCaptainCell({ flight: { pilot } }: Props) {
  if (pilot === null) {
    return (
      <span className="flex min-w-0 items-center gap-2.5">
        <EmptyCrewAvatar size="sm" />
        <span className="truncate text-gray-500 dark:text-gray-400">No captain</span>
      </span>
    );
  }

  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <CrewAvatar name={pilot.name} size="sm" tone="flight-deck" />
      <span className="min-w-0">
        <span className="block truncate text-gray-900 dark:text-white">{pilot.name}</span>
        <span className="block truncate font-mono text-xs/4 text-gray-500 dark:text-gray-400">
          {pilot.pilotLicenseId}
        </span>
      </span>
    </span>
  );
}
