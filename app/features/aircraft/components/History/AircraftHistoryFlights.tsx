import React from "react";
import { FaArrowRight } from "react-icons/fa";
import { Link } from "react-router";
import type { AircraftHistoryEntry, AircraftHistoryFlight } from "~/features/aircraft/model/aircraftHistory.model";
import { arrivalOf, isDiverted } from "~/features/aircraft/model/calculation/aircraftHistory.calculation";
import { withYouState } from "~/features/aircraft/model/mapper/aircraftHistory.mapper";
import { formatDuration } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";

type Props = {
  entry: AircraftHistoryEntry;
};

type RowProps = {
  flight: AircraftHistoryFlight;
};

function FlightRow({ flight }: RowProps) {
  const arrival = arrivalOf(flight);
  const diverted = isDiverted(flight);
  const flownOn = flight.offBlock === null ? null : dateToIcaoDate(flight.offBlock);
  const finished = flight.landingAirport !== null;

  return (
    <li>
      <Link
        to={`/track/${flight.id}`}
        viewTransition
        className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 rounded-lg px-2 py-2.5 transition-colors outline-none hover:bg-indigo-50 focus-visible:bg-indigo-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 motion-reduce:transition-none dark:hover:bg-indigo-500/10 dark:focus-visible:bg-indigo-500/10 dark:focus-visible:ring-indigo-400"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="font-mono text-sm font-bold text-gray-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">
            {flight.flightNumber}
          </span>
          <span className="flex shrink-0 items-center gap-1 font-mono text-xs text-gray-600 dark:text-gray-300">
            {flight.departureAirport.iataCode}
            <FaArrowRight aria-hidden={true} size={9} className="shrink-0 text-gray-500 dark:text-gray-400" />
            <span className="sr-only">to</span>
            {arrival.iataCode}
          </span>
          {diverted && (
            <span className="truncate rounded-md bg-orange-100 px-1.5 py-px text-xs font-medium text-orange-800 dark:bg-orange-900/40 dark:text-orange-200">
              Diverted from {flight.destinationAirport.iataCode}
            </span>
          )}
        </span>
        <span className="justify-self-end font-mono text-sm font-medium tabular-nums text-gray-900 dark:text-white">
          {finished ? (
            flight.blockMinutes === null ? (
              "–"
            ) : (
              formatDuration(flight.blockMinutes)
            )
          ) : (
            <span className="flex items-center gap-1.5 font-sans text-xs font-medium text-indigo-700 dark:text-indigo-300">
              <span aria-hidden={true} className="size-1.5 rounded-full bg-indigo-600 dark:bg-indigo-300" />
              {withYouState(flight)}
            </span>
          )}
        </span>
        <span className="min-w-0 truncate text-xs text-gray-500 dark:text-gray-400">
          {flight.departureAirport.city.name} to {arrival.city.name}
        </span>
        <span className="justify-self-end font-mono text-xs tabular-nums text-gray-500 dark:text-gray-400">
          {flownOn ?? "Not yet off block"}
        </span>
      </Link>
    </li>
  );
}

export function AircraftHistoryFlights({ entry }: Props) {
  const flights = entry.flights.length;

  return (
    <TintedCard
      title={`Your flights with ${entry.registration}`}
      aside={
        <span className="font-mono text-xs tabular-nums text-gray-500 dark:text-gray-400">
          {flights === 1 ? "1 flight" : `${flights.toLocaleString("en-US")} flights`}
        </span>
      }
      className="h-full"
    >
      <ul className="-mx-2 flex flex-col divide-y divide-gray-200/80 dark:divide-gray-800">
        {entry.flights.map((flight) => (
          <FlightRow key={flight.id} flight={flight} />
        ))}
      </ul>
    </TintedCard>
  );
}
