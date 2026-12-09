import React from "react";
import { LuHistory } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

type Props = {
  flight: Flight;
  className?: string;
};

export function FlightHistoryDate({ flight, className }: Props) {
  const date = flight.timesheet.actual?.offBlockTime ?? flight.timesheet.scheduled.offBlockTime;

  return (
    <span className={twMerge("flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300", className)}>
      <LuHistory aria-hidden={true} className="size-4 shrink-0 text-gray-500 dark:text-gray-400" />
      {flight.status === FlightStatus.Cancelled ? "Planned" : "Flown"}
      <span className="font-bold text-gray-900 dark:text-white">
        <FormattedIcaoDate date={date} />
      </span>
    </span>
  );
}
