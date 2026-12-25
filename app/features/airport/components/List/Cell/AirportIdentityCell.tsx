import React from "react";
import { AirportOutlineAvatar } from "~/features/airport/components/Airport/AirportOutlineAvatar";
import { AirportShapeFrame } from "~/features/airport/components/Airport/AirportShapeFrame";
import type { ListedAirport } from "~/features/airport/model/airport.model";

type Props = {
  airport: Pick<ListedAirport, "id" | "iataCode" | "icaoCode">;
};

export function AirportIdentityCell({ airport }: Props) {
  return (
    <span className="flex min-w-0 items-center gap-2.5 px-1 py-2.5 @xl:px-3">
      <AirportOutlineAvatar airportId={airport.id} fallback={<AirportShapeFrame shape={null} />} />
      <span className="min-w-0">
        <span className="block truncate font-mono text-sm font-bold text-gray-900 @xl:text-base dark:text-white">
          {airport.iataCode}
        </span>
        <span className="block truncate font-mono text-xs text-gray-500 dark:text-gray-400">{airport.icaoCode}</span>
      </span>
    </span>
  );
}
