import React from "react";
import { FaTowerObservation } from "react-icons/fa6";
import { AirportOutlineAvatar } from "~/features/airport/components/Airport/AirportOutlineAvatar";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { formatDayDate } from "~/features/stats/model/mapper/heatmap.mapper";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { OptionAvatarFrame } from "~/shared/ui/Form/AdvancedSelect/OptionAvatarFrame";

type Props = {
  icaoCode: string;
  airport: AirportMarker | undefined;
  firstVisitAt: string;
};

const NO_OUTLINE = (
  <OptionAvatarFrame>
    <FaTowerObservation className="text-gray-500 dark:text-gray-400" size={14} aria-hidden={true} />
  </OptionAvatarFrame>
);

export function AirportVisitCard({ icaoCode, airport, firstVisitAt }: Props) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
      {airport ? <AirportOutlineAvatar airportId={airport.id} fallback={NO_OUTLINE} /> : NO_OUTLINE}

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 font-mono text-lg font-bold text-gray-900 dark:text-white">
            {airport?.iataCode ?? icaoCode}
          </span>
          {airport && (
            <>
              <span className="shrink-0 text-gray-300 dark:text-gray-600">|</span>
              <span className="truncate text-sm font-medium text-gray-700 dark:text-gray-200">{airport.name}</span>
            </>
          )}
        </div>
        <div className="truncate text-sm text-gray-500 dark:text-gray-400">
          {airport ? `${airport.city.name}, ${airport.country.name}` : "Airport details unavailable"}
        </div>
      </div>

      <span className="shrink-0 text-end">
        <FigureLabel>First visit</FigureLabel>
        <span className="mt-0.5 block whitespace-nowrap font-mono text-xs tabular-nums text-gray-700 dark:text-gray-200">
          {formatDayDate(new Date(firstVisitAt))}
        </span>
      </span>
    </div>
  );
}
