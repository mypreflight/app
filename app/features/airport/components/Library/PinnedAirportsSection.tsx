import React, { useId, useMemo } from "react";
import { LuPin } from "react-icons/lu";
import { Link } from "react-router";
import { LoadedAirportDiagramPlate } from "~/features/airport/components/Library/LoadedAirportDiagramPlate";
import {
  LIBRARY_HEADING,
  LIBRARY_HEADING_ASIDE,
  LIBRARY_HEADING_ROW,
  LOCAL_TIME_REFRESH_MS,
} from "~/features/airport/components/Library/libraryLayout";
import { PinToggle } from "~/features/airport/components/Library/PinToggle";
import { useAirportRunways } from "~/features/airport/hooks/useAirportRunways";
import { type PinnedAirport, usePinnedAirports } from "~/features/airport/hooks/usePinnedAirports";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { type DiagramRunway, DiagramSize } from "~/features/airport/model/airportDiagram.model";
import { useNow } from "~/shared/hooks/useNow";
import { dateToTimezoneTime } from "~/shared/ui/Date/FormattedTimezoneTime";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";

const NO_RUNWAYS: DiagramRunway[] = [];

type Props = {
  airports: AirportMarker[];
};

type PinnedAirportTileProps = {
  airport: PinnedAirport;
  timezone: string | undefined;
  runways: DiagramRunway[];
  now: Date;
  onUnpin: () => void;
};

function PinnedAirportTile({ airport, timezone, runways, now, onUnpin }: PinnedAirportTileProps) {
  return (
    <li className="group relative flex flex-col rounded-xl border border-gray-200 bg-white transition-colors hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700">
      <LoadedAirportDiagramPlate
        airportId={airport.id}
        runways={runways}
        size={DiagramSize.Tile}
        className="h-30 w-full rounded-t-[11px] border-0 border-b data-[empty]:border-b"
      />
      <span className="flex min-w-0 flex-col gap-0.5 px-3.5 pb-3 pt-2.5">
        <span className="flex items-baseline gap-2 font-mono">
          <Link
            to={`/airports-library/${airport.id}`}
            viewTransition
            aria-label={`${airport.name}, ${airport.iataCode}`}
            className="text-base font-bold text-gray-900 after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-indigo-500 dark:text-white"
          >
            {airport.iataCode}
          </Link>
          <span className="text-xs text-gray-600 dark:text-gray-400">{airport.icaoCode}</span>
          {timezone && (
            <span className="ms-auto text-xs text-gray-600 tabular-nums dark:text-gray-400">
              {dateToTimezoneTime(now, timezone)} local
            </span>
          )}
        </span>
        <span className="truncate text-sm font-semibold text-gray-900 dark:text-white">{airport.name}</span>
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
          <CountryFlag code={airport.country.code} name={airport.country.name} />
          <span className="truncate">
            {airport.city.name}, {airport.country.name}
          </span>
        </span>
      </span>
      <PinToggle code={airport.iataCode} pinned={true} onToggle={onUnpin} className="absolute end-2 top-2" />
    </li>
  );
}

export function PinnedAirportsSection({ airports }: Props) {
  const titleId = useId();
  const now = useNow(LOCAL_TIME_REFRESH_MS);
  const { pinned, unpin } = usePinnedAirports();
  const pinnedIds = useMemo(() => pinned.map(({ id }) => id), [pinned]);
  const runways = useAirportRunways(pinnedIds);
  const timezones = useMemo(() => new Map(airports.map(({ id, timezone }) => [id, timezone])), [airports]);

  return (
    <section aria-labelledby={titleId} className="@container/pinned">
      <div className={LIBRARY_HEADING_ROW}>
        <h2 id={titleId} className={LIBRARY_HEADING}>
          Pinned
        </h2>
        <span className={`${LIBRARY_HEADING_ASIDE} font-mono`}>{pinned.length}</span>
      </div>
      {pinned.length === 0 ? (
        <p className="flex min-h-16 items-center justify-center gap-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-3.5 text-center text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-400">
          <LuPin aria-hidden={true} className="size-4.5 shrink-0" />
          Pin an airport from the list below. It stays here and in the side menu, in this browser.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 @3xl/pinned:grid-cols-3 @5xl/pinned:grid-cols-4 sm:gap-4">
          {pinned.map((airport) => (
            <PinnedAirportTile
              key={airport.id}
              airport={airport}
              timezone={timezones.get(airport.id)}
              runways={runways.get(airport.id) ?? NO_RUNWAYS}
              now={now}
              onUnpin={() => unpin(airport.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
