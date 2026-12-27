import React from "react";
import { LuPackage } from "react-icons/lu";
import { Link } from "react-router";
import { operationsLinks } from "~/features/flight/components/List/FlightListLinks";
import { type Flight, FlightServiceType } from "~/features/flight/model/flight.model";

type Props = {
  flight: Flight;
};

export function MovementFlightCell({ flight }: Props) {
  return (
    <span className="block min-w-0">
      <span className="flex items-center gap-1.5">
        <Link
          to={operationsLinks.flight(flight)}
          viewTransition
          className="relative z-10 truncate font-mono text-base/5 font-bold text-gray-900 transition-colors hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
        >
          {flight.flightNumber}
        </Link>
        {flight.serviceType === FlightServiceType.Cargo && (
          <LuPackage aria-label="Cargo" className="size-3.5 shrink-0 text-gray-500 dark:text-gray-400" />
        )}
      </span>
      <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">
        {flight.pilot?.name ?? "No captain"}
      </span>
    </span>
  );
}
