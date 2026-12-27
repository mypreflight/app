import React from "react";
import { twMerge } from "tailwind-merge";
import { AircraftRegistrationLink } from "~/features/aircraft/components/Aircraft/AircraftRegistrationLink";
import { TimeAhead } from "~/features/flight/components/Dashboard/Tracking/Card/TimeAhead";
import { TimeCertaintyMark } from "~/features/flight/components/Dashboard/Tracking/TimeCertaintyMark";
import { blockTimeSummary } from "~/features/flight/model/calculation/blockEvents.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import type { OceanicEntry } from "~/features/flight/model/oceanicEntry.model";
import { OperatorFin } from "~/features/operator/components/OperatorFin";
import { formatDuration } from "~/shared/lib/time";

type IdentityProps = {
  flight: Flight;
  diverted: boolean;
  showsBlockTime?: boolean;
  showsCities?: boolean;
  citiesClassName?: string;
};

type Props = {
  flight: Flight;
  diverted: boolean;
  showsCities?: boolean;
  /** Null outside an ocean crossing and once it is behind. */
  entry?: OceanicEntry | null;
  now: Date;
};

const STRUCK = "text-gray-500 line-through decoration-2 dark:text-gray-400";
const CONNECTOR = "w-6 border-t border-dashed border-gray-300 dark:border-gray-600";

export function FlightTopBarIdentity({
  flight,
  diverted,
  showsBlockTime = true,
  showsCities = true,
  citiesClassName,
}: IdentityProps) {
  const block = blockTimeSummary(flight.timesheet);
  const { departureAirport, destinationAirport, aircraft } = flight;

  return (
    <>
      <span className="size-5 shrink-0">
        <OperatorFin operator={flight.operator} />
      </span>
      <h1 className="whitespace-nowrap font-mono text-sm font-bold leading-none text-gray-900 dark:text-white">
        {flight.flightNumber}
      </h1>
      <span className="whitespace-nowrap font-mono text-sm font-bold leading-none text-gray-900 dark:text-white">
        {departureAirport.iataCode}
        <span aria-hidden={true}> – </span>
        <span className="sr-only"> to </span>
        <span className={twMerge(diverted && STRUCK)}>{destinationAirport.iataCode}</span>
      </span>
      {showsCities && (
        <span
          className={twMerge(
            "flex items-center gap-2 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300",
            citiesClassName,
          )}
        >
          {departureAirport.city.name}
          {showsBlockTime ? (
            <span
              title="Block time"
              className="flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums text-gray-500 dark:text-gray-400"
            >
              <span className={CONNECTOR} aria-hidden={true} />
              <span className="sr-only">Block time</span>
              {block.provenance !== "actual" && <TimeCertaintyMark certainty={block.provenance} />}
              {formatDuration(block.minutes)}
              <span className={CONNECTOR} aria-hidden={true} />
            </span>
          ) : (
            <span className={CONNECTOR} aria-hidden={true} />
          )}
          <span className={twMerge(diverted && STRUCK)}>{destinationAirport.city.name}</span>
        </span>
      )}
      <span className="size-1 shrink-0 rounded-full bg-gray-400 dark:bg-gray-600" aria-hidden={true} />
      <span className="whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
        <AircraftRegistrationLink
          aircraftId={aircraft.id}
          registration={aircraft.registration}
          className="font-mono font-bold text-gray-700 hover:text-indigo-700 hover:underline dark:text-gray-300 dark:hover:text-indigo-300"
        />{" "}
        ({aircraft.airframe.name})
      </span>
    </>
  );
}

export function FlightTopBar({ flight, diverted, showsCities = true, entry = null, now }: Props) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-5">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3.5 gap-y-1">
        <FlightTopBarIdentity
          flight={flight}
          diverted={diverted}
          showsCities={showsCities}
          citiesClassName={entry === null ? undefined : "max-xl:hidden"}
        />
      </div>
      {entry !== null && (
        <div className="shrink-0 whitespace-nowrap">
          <TimeAhead label={`Oceanic entry, ${entry.fix}`} at={entry.at} now={now} />
        </div>
      )}
    </div>
  );
}
