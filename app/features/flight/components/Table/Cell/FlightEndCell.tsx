import React from "react";
import { Link } from "react-router";
import type { FlightListLinks } from "~/features/flight/components/List/FlightListLinks";
import type { BlockEventKey } from "~/features/flight/model/blockEvents.model";
import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { isSameUtcDay } from "~/shared/lib/date";
import { getTimeDifferenceInMinutes } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

const PROVENANCE = { actual: "actual", estimated: "est.", scheduled: "sched." };

type Props = {
  flight: Flight;
  end: "departure" | "arrival";
  links: FlightListLinks;
};

export function FlightEndCell({ flight, end, links }: Props) {
  const airport = end === "departure" ? flight.departureAirport : flight.destinationAirport;
  const key: BlockEventKey = end === "departure" ? "offBlockTime" : "onBlockTime";
  const { time, provenance, scheduled } = resolveBlockTime(key, flight.timesheet);
  const late = provenance === "scheduled" ? 0 : getTimeDifferenceInMinutes(scheduled, time);
  const isImpliedByDelay = provenance === "actual" && late !== 0;
  const isOnAnotherDay = !isSameUtcDay(time, flight.timesheet.scheduled.offBlockTime);

  return (
    <span className="flex min-w-0 items-start justify-between gap-1.5">
      <span className="min-w-8 flex-1">
        <Link
          to={links.airport(airport.id)}
          viewTransition
          className="relative z-10 inline-block font-mono text-base/5 font-bold text-gray-900 transition-colors hover:text-indigo-600 pointer-coarse:pointer-events-none dark:text-white dark:hover:text-indigo-400"
        >
          {airport.iataCode}
        </Link>
        <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">{airport.city.name}</span>
      </span>
      <span className="min-w-0 text-right tabular-nums">
        <span className="block text-gray-900 dark:text-white">
          <FormattedIcaoTime date={time} />
        </span>
        <span className="flex flex-wrap justify-end gap-x-1.5 text-xs/4 text-gray-500 dark:text-gray-400">
          {isOnAnotherDay && <span className="font-mono">{dateToIcaoDate(time).slice(0, 5)}</span>}
          <span className="whitespace-nowrap">
            <span className={isImpliedByDelay ? "max-sm:sr-only" : undefined}>{PROVENANCE[provenance]}</span>
            {late !== 0 && (
              <span
                className={
                  late > 0
                    ? "font-bold text-amber-700 dark:text-amber-400"
                    : "font-bold text-green-700 dark:text-green-400"
                }
              >
                {" "}
                {late > 0 ? `+${late}` : `−${-late}`}
                <span className="sr-only"> minutes</span>
              </span>
            )}
          </span>
        </span>
      </span>
    </span>
  );
}
