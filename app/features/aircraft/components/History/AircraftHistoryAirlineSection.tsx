import React, { useId } from "react";
import { AircraftHistoryCard } from "~/features/aircraft/components/History/AircraftHistoryCard";
import type { AircraftHistoryAirline } from "~/features/aircraft/model/aircraftHistory.model";
import { airlineSummary } from "~/features/aircraft/model/mapper/aircraftHistory.mapper";
import { hasOperatorFin, OperatorFin } from "~/features/operator/components/OperatorFin";

type Props = {
  airline: AircraftHistoryAirline;
};

export function AircraftHistoryAirlineSection({ airline }: Props) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <header className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
        {hasOperatorFin(airline.operator) && (
          <span aria-hidden={true} className="flex h-5 w-[30px] shrink-0 items-center justify-center">
            <OperatorFin operator={airline.operator} />
          </span>
        )}
        <h2 id={titleId} className="truncate text-base font-semibold text-gray-900 dark:text-white">
          {airline.operator.shortName}
        </h2>
        <p className="ms-auto font-mono text-sm tabular-nums text-gray-600 dark:text-gray-400">
          {airlineSummary(airline)}
        </p>
      </header>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
        {airline.aircraft.map((entry) => (
          <li key={entry.id} className="flex min-w-0 flex-col">
            <AircraftHistoryCard entry={entry} />
          </li>
        ))}
      </ul>
    </section>
  );
}
