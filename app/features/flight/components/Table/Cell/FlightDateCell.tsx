import React from "react";
import type { Flight } from "~/features/flight/model/flight.model";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

type Props = {
  flight: Flight;
  isUnderItsDay: boolean;
};

export function FlightDateCell({ flight, isUnderItsDay }: Props) {
  const { offBlockTime } = flight.timesheet.scheduled;

  return (
    <span className="block min-w-0 tabular-nums">
      <span className="block font-semibold text-gray-900 dark:text-white">
        {isUnderItsDay ? <FormattedIcaoTime date={offBlockTime} /> : <FormattedIcaoDate date={offBlockTime} />}
      </span>
      <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">
        {isUnderItsDay ? "scheduled" : <FormattedIcaoTime date={offBlockTime} />}
      </span>
    </span>
  );
}
