import { useMemo } from "react";
import { useNearestAirports } from "~/features/airport/hooks/useNearestAirports";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import { formatBearing } from "~/features/route/model/mapper/routeFigures.mapper";
import { distanceInNauticalMiles, initialBearing } from "~/shared/lib/greatCircle";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

const SHOWN = 4;

type Props = {
  aircraft: FlightPathElement;
};

/** The airports nearest to the aircraft now, with the way to each. */
export function NearestAirportsCard({ aircraft }: Props) {
  const { latitude, longitude } = aircraft;
  const anchor = useMemo(() => ({ point: { latitude, longitude }, airport: null }), [latitude, longitude]);
  const { airports, loading, failed } = useNearestAirports(anchor);
  const nearest = airports
    .map((airport) => ({ airport, distanceNm: distanceInNauticalMiles(aircraft, airport.location) }))
    .sort((a, b) => a.distanceNm - b.distanceNm)
    .slice(0, SHOWN);

  return (
    <TintedCard title="Nearest airports">
      {loading && <span aria-busy="true" className="h-24 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />}
      {failed && <p className={TINTED_MUTED}>The nearest airports could not be read.</p>}
      {nearest.length > 0 && (
        <ul className="flex flex-col divide-y divide-gray-200/80 dark:divide-gray-800">
          {nearest.map(({ airport, distanceNm }) => (
            <li key={airport.id} className="flex items-baseline gap-3 py-1.5 text-sm first:pt-0 last:pb-0">
              <span className="w-9 font-mono font-bold text-gray-900 dark:text-white">{airport.iataCode}</span>
              <span className="min-w-0 truncate text-gray-600 dark:text-gray-300">{airport.name}</span>
              <span className="ms-auto shrink-0 font-mono tabular-nums text-gray-900 dark:text-white">
                {Math.round(distanceNm)}
                <span className="ms-0.5 text-xs text-gray-500 dark:text-gray-400">nm</span>
              </span>
              <span className="w-9 shrink-0 text-end font-mono tabular-nums text-gray-500 dark:text-gray-400">
                {formatBearing(
                  initialBearing(latitude, longitude, airport.location.latitude, airport.location.longitude),
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </TintedCard>
  );
}
