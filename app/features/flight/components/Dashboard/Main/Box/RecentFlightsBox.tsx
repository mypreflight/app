import React from "react";
import { FaArrowRight } from "react-icons/fa";
import { FaTriangleExclamation } from "react-icons/fa6";
import { LuPlaneLanding } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { listOffBlockTimeOf } from "~/features/flight/model/calculation/flightListTimes.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { historyFlightPath } from "~/features/flight/model/mapper/historyView.mapper";
import { OperatorFin } from "~/features/operator/components/OperatorFin";
import { dateToDayMonth } from "~/shared/ui/Date/FormattedIcaoDate";
import { EmptyState } from "~/shared/ui/Layout/EmptyState";
import { TilePlaceholder } from "~/shared/ui/Layout/TilePlaceholder";
import { TintedCard, TintedCardOpener } from "~/shared/ui/Layout/TintedCard";
import { TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  flights: Flight[];
  failed: boolean;
};

type RecentFlightRowProps = {
  flight: Flight;
};

function RecentFlightRow({ flight }: RecentFlightRowProps) {
  const { departureAirport, destinationAirport } = flight;
  const flownOn = dateToDayMonth(listOffBlockTimeOf(flight));

  return (
    <li className="col-span-4 grid grid-cols-subgrid">
      <Link
        to={historyFlightPath(flight.id)}
        viewTransition
        aria-label={`${flight.flightNumber}, ${departureAirport.iataCode} to ${destinationAirport.iataCode}, ${flownOn}`}
        className="relative z-[1] col-span-4 grid grid-cols-subgrid items-center px-3 py-2 transition-colors hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 motion-reduce:transition-none dark:hover:bg-gray-800/60 dark:focus-visible:ring-indigo-400 pointer-coarse:py-3"
      >
        <span className="flex size-7 items-center justify-center">
          <OperatorFin operator={flight.operator} />
        </span>
        <span className="truncate font-mono text-sm font-bold text-gray-900 dark:text-white">
          {flight.flightNumber}
        </span>
        <span className="flex items-center gap-1.5 font-mono text-sm text-gray-700 dark:text-gray-200">
          {departureAirport.iataCode}
          <FaArrowRight aria-hidden={true} size={9} className="shrink-0 text-gray-500 dark:text-gray-400" />
          {destinationAirport.iataCode}
        </span>
        <span className="text-end font-mono text-xs tabular-nums text-gray-500 dark:text-gray-400">{flownOn}</span>
      </Link>
    </li>
  );
}

export function RecentFlightsBox({ flights, failed }: Props) {
  const opener = <TintedCardOpener to="/flight-history">Flight history</TintedCardOpener>;

  if (failed) {
    return (
      <TintedCard title="Recent flights" opener={opener}>
        <TilePlaceholder
          icon={FaTriangleExclamation}
          hint="Your recent flights could not be loaded. Reload the page to try again."
        />
      </TintedCard>
    );
  }

  if (flights.length === 0) {
    return (
      <TintedCard title="Recent flights">
        <EmptyState
          icon={LuPlaneLanding}
          title="No finished flights yet"
          description="Each flight shows here once it closes."
        />
      </TintedCard>
    );
  }

  return (
    <TintedCard title="Recent flights" opener={opener}>
      <ol
        className={twMerge(
          TINTED_TILE,
          "grid grid-cols-[auto_minmax(0,1fr)_auto_auto] gap-x-3 divide-y divide-gray-200/80 overflow-hidden py-1 dark:divide-gray-800",
        )}
      >
        {flights.map((flight) => (
          <RecentFlightRow key={flight.id} flight={flight} />
        ))}
      </ol>
    </TintedCard>
  );
}
