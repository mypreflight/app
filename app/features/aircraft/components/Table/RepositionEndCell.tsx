import React from "react";
import { Link } from "react-router";
import type { RepositionAirport } from "~/features/aircraft/model/aircraft.model";
import { operationsLinks } from "~/features/flight/components/List/FlightListLinks";

type Props = {
  airport: RepositionAirport;
};

export function RepositionEndCell({ airport }: Props) {
  return (
    <span className="block min-w-0">
      <Link
        to={operationsLinks.airport(airport.id)}
        viewTransition
        className="relative z-10 inline-block font-mono text-base/5 font-bold text-gray-900 transition-colors hover:text-indigo-600 pointer-coarse:pointer-events-none dark:text-white dark:hover:text-indigo-400"
      >
        {airport.iataCode}
      </Link>
      <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">{airport.name}</span>
    </span>
  );
}
