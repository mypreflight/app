import { Badge } from "flowbite-react";
import React from "react";
import { translateFlightFlag, translateStatus } from "~/features/flight/i18n";
import { flagOf, statusToneOf } from "~/features/flight/model/calculation/flightTable.calculation";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import { FlightFlag } from "~/features/flight/model/flightListQuery.model";
import { StatusDot } from "~/shared/ui/DataTable/StatusDot";

type Props = {
  flight: Flight;
};

function waitsFor(flight: Flight): string | null {
  if (flight.status === FlightStatus.Created) return "Not released yet";
  if (flight.status === FlightStatus.Ready && flight.pilot !== null) return "Waiting for check-in";

  return null;
}

export function FlightStateCell({ flight }: Props) {
  const flag = flagOf(flight);
  const needsCaptain = flight.status === FlightStatus.Ready && flight.pilot === null;
  const waiting = waitsFor(flight);

  return (
    <span className="block min-w-0">
      <span className="flex min-w-0 items-center gap-2">
        <StatusDot tone={statusToneOf(flight.status)} />
        <span className="truncate text-gray-900 dark:text-white">
          {translateStatus(flight.status, flight.serviceType)}
        </span>
      </span>
      {flag !== null && (
        <Badge size="xs" color={flag === FlightFlag.Emergency ? "failure" : "warning"} className="ms-4 mt-0.5 w-fit">
          {translateFlightFlag(flag)}
        </Badge>
      )}
      {flag === null && needsCaptain && (
        <span className="ms-4 block truncate text-xs/4 font-semibold text-amber-700 dark:text-amber-400">
          Needs a captain
        </span>
      )}
      {flag === null && waiting !== null && (
        <span className="ms-4 block truncate text-xs/4 text-gray-500 dark:text-gray-400">{waiting}</span>
      )}
    </span>
  );
}
