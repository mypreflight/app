import React from "react";
import { Link } from "react-router";
import { AirportOutlineAvatar } from "~/features/airport/components/Airport/AirportOutlineAvatar";
import { AirportShapeFrame } from "~/features/airport/components/Airport/AirportShapeFrame";
import type { ListedAirport } from "~/features/airport/model/airport.model";

type Props = {
  airport: Pick<ListedAirport, "id" | "name" | "iataCode" | "icaoCode">;
};

export function AirportNameCell({ airport }: Props) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <AirportOutlineAvatar airportId={airport.id} fallback={<AirportShapeFrame shape={null} />} />
      <span className="min-w-0">
        <Link
          to={`/airports/${airport.id}`}
          viewTransition
          className="relative z-10 block truncate font-semibold text-gray-900 transition-colors hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
        >
          {airport.name}
        </Link>
        <span className="block truncate font-mono text-xs/4 text-gray-500 dark:text-gray-400">
          {airport.iataCode} {airport.icaoCode}
        </span>
      </span>
    </span>
  );
}
