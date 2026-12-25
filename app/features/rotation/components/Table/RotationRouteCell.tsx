import React from "react";
import { startsElsewhere } from "~/features/rotation/model/calculation/rotationTable.calculation";
import type { RotationLeg } from "~/features/rotation/model/rotation.model";

type Props = {
  legs: RotationLeg[];
};

export function RotationRouteCell({ legs }: Props) {
  if (legs.length === 0) return <span className="text-gray-500 dark:text-gray-400">No legs yet</span>;

  return (
    <span className="flex min-w-0 flex-wrap items-end gap-y-1 font-mono">
      {legs.map((leg, index) => (
        <React.Fragment key={leg.id}>
          {(index === 0 || startsElsewhere(legs, index)) && (
            <span className={`font-bold text-gray-900 dark:text-white ${index > 0 ? "ms-5" : ""}`}>
              {leg.departure.iataCode}
            </span>
          )}
          <span className="flex min-w-15 flex-col items-center px-1.5 pb-2">
            <span className="text-xs/4 text-gray-500 dark:text-gray-400">{leg.flightNumber}</span>
            <span aria-hidden={true} className="h-0.5 w-full bg-indigo-300 dark:bg-indigo-700" />
          </span>
          <span className="font-bold text-gray-900 dark:text-white">{leg.arrival.iataCode}</span>
        </React.Fragment>
      ))}
    </span>
  );
}
