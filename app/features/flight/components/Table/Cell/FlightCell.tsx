import React from "react";
import { LuPackage } from "react-icons/lu";
import { Link } from "react-router";
import type { FlightListLinks } from "~/features/flight/components/List/FlightListLinks";
import { type Flight, FlightServiceType } from "~/features/flight/model/flight.model";
import { OperatorFin } from "~/features/operator/components/OperatorFin";

type Props = {
  flight: Flight;
  links: FlightListLinks;
};

export function FlightCell({ flight, links }: Props) {
  const operatorHref = links.operator(flight);
  const fin = <OperatorFin operator={flight.operator} />;

  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {operatorHref === null ? (
        <span className="flex size-8 shrink-0 items-center justify-center">{fin}</span>
      ) : (
        <Link
          to={operatorHref}
          viewTransition
          aria-label={flight.operator.shortName}
          className="relative z-10 flex size-8 shrink-0 items-center justify-center transition-opacity hover:opacity-70"
        >
          {fin}
        </Link>
      )}
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <Link
            to={links.flight(flight)}
            viewTransition
            className="relative z-10 truncate font-mono text-base/5 font-bold text-gray-900 transition-colors hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
          >
            {flight.flightNumber}
          </Link>
          {flight.serviceType === FlightServiceType.Cargo && (
            <LuPackage aria-label="Cargo" className="size-3.5 shrink-0 text-gray-500 dark:text-gray-400" />
          )}
        </span>
        <Link
          to={links.aircraft(flight)}
          viewTransition
          className="relative z-10 block truncate font-mono text-xs/4 text-gray-500 transition-colors hover:text-indigo-600 pointer-coarse:pointer-events-none dark:text-gray-400 dark:hover:text-indigo-400"
        >
          {flight.aircraft.registration} {flight.aircraft.airframe.type}
        </Link>
      </span>
    </span>
  );
}
