import React, { memo } from "react";
import { FaArrowRight } from "react-icons/fa";
import { Link } from "react-router";
import { FirstLandingStamp } from "~/features/flight/components/List/History/FirstLandingStamp";
import type { HistoryFlight } from "~/features/flight/model/flightHistory.model";
import { historyCities } from "~/features/flight/model/mapper/flightHistory.mapper";
import { historyFlightPath } from "~/features/flight/model/mapper/historyView.mapper";
import { OperatorFin } from "~/features/operator/components/OperatorFin";
import { formatDuration } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

type Props = {
  flight: HistoryFlight;
  highlighted: boolean;
  onHover: (flightId: string | null) => void;
  onOpen: (flightId: string) => void;
};

function isPlainClick(event: React.MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export const FlightHistoryPanelRow = memo(function FlightHistoryPanelRow({
  flight,
  highlighted,
  onHover,
  onOpen,
}: Props) {
  const { departureAirport, destinationAirport } = flight;
  const flownOn = flight.offBlock === null ? null : dateToIcaoDate(flight.offBlock);
  const blockTime = flight.blockMinutes === null ? null : formatDuration(flight.blockMinutes);
  const cities = historyCities(flight);
  const label = [
    flight.flightNumber,
    cities,
    flownOn,
    blockTime === null ? null : `block time ${blockTime}`,
    flight.firstLandingInCity ? `first landing in ${destinationAirport.city.name}` : null,
  ]
    .filter((part) => part !== null)
    .join(", ");

  return (
    <li data-history-row={flight.id}>
      <Link
        to={historyFlightPath(flight.id)}
        prefetch="intent"
        aria-label={label}
        data-highlighted={highlighted || undefined}
        onClick={(event) => {
          if (!isPlainClick(event)) return;
          event.preventDefault();
          onOpen(flight.id);
        }}
        onMouseEnter={() => onHover(flight.id)}
        onMouseLeave={() => onHover(null)}
        onFocus={() => onHover(flight.id)}
        onBlur={() => onHover(null)}
        className="group grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-4 py-2.5 transition-colors outline-none hover:bg-indigo-50 focus-visible:bg-indigo-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 data-highlighted:bg-indigo-50 motion-reduce:transition-none dark:hover:bg-indigo-500/10 dark:focus-visible:bg-indigo-500/10 dark:focus-visible:ring-indigo-400 dark:data-highlighted:bg-indigo-500/10 pointer-coarse:py-3"
      >
        <span className="row-span-2 flex size-8 items-center justify-center">
          <OperatorFin operator={flight.operator} />
        </span>
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono text-sm font-bold text-gray-900 group-hover:text-indigo-700 group-data-highlighted:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300 dark:group-data-highlighted:text-indigo-300">
            {flight.flightNumber}
          </span>
          <span className="flex shrink-0 items-center gap-1 font-mono text-xs text-gray-600 dark:text-gray-300">
            {departureAirport.iataCode}
            <FaArrowRight aria-hidden={true} size={9} className="shrink-0 text-gray-500 dark:text-gray-400" />
            {destinationAirport.iataCode}
          </span>
          {flight.firstLandingInCity && <FirstLandingStamp city={destinationAirport.city.name} />}
        </span>
        <span className="justify-self-end font-mono text-sm font-medium tabular-nums text-gray-900 dark:text-white">
          {blockTime}
        </span>
        <span className="min-w-0 truncate text-xs text-gray-500 dark:text-gray-400">{cities}</span>
        <span className="justify-self-end font-mono text-xs tabular-nums text-gray-500 dark:text-gray-400">
          {flownOn}
        </span>
      </Link>
    </li>
  );
});
