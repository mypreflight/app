import React from "react";
import { FaPlane } from "react-icons/fa6";
import {
  expectedBlockMinutesOf,
  hasArrived,
  planePositionOf,
} from "~/features/flight/model/calculation/flightTable.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { formatClockDuration } from "~/shared/lib/time";

type Props = {
  flight: Flight;
};

export function FlightBlockCell({ flight }: Props) {
  const plane = planePositionOf(flight.status);
  const isDone = hasArrived(flight.status);
  const flown = isDone ? 1 : (plane ?? 0);

  return (
    <span className="mx-auto block w-full max-w-24 text-center">
      <span aria-hidden={true} className="relative mx-1 my-1 flex h-3 items-center">
        <span className="h-0.5 w-full bg-gray-300 dark:bg-gray-600" />
        <span className="absolute left-0 h-0.5 bg-indigo-600 dark:bg-indigo-400" style={{ width: `${flown * 100}%` }} />
        <span className="absolute -left-1 size-2 rounded-full border-2 border-indigo-400 bg-white dark:bg-gray-900" />
        <span
          className={`absolute -right-1 size-2 rounded-full border-2 border-indigo-400 ${isDone ? "bg-indigo-600 dark:bg-indigo-400" : "bg-white dark:bg-gray-900"}`}
        />
        {plane !== null && (
          <span
            className="absolute -translate-x-1/2 bg-white px-0.5 text-indigo-700 dark:bg-gray-900 dark:text-indigo-300"
            style={{ left: `${plane * 100}%` }}
          >
            <FaPlane className="size-3.5" />
          </span>
        )}
      </span>
      <span className="block font-mono text-xs/4 tabular-nums text-gray-500 dark:text-gray-400">
        {formatClockDuration(expectedBlockMinutesOf(flight))}
      </span>
    </span>
  );
}
