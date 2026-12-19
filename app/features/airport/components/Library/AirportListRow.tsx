import React, { type ReactNode } from "react";
import { Link } from "react-router";
import { AirportDiagramPlate } from "~/features/airport/components/Library/AirportDiagramPlate";
import { PinToggle } from "~/features/airport/components/Library/PinToggle";
import type { Airport } from "~/features/airport/model/airport.model";
import { type DiagramRunway, DiagramSize } from "~/features/airport/model/airportDiagram.model";
import { dateToTimezoneTime } from "~/shared/ui/Date/FormattedTimezoneTime";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";

type Props = {
  airport: Airport;
  runways: DiagramRunway[];
  here: boolean;
  distanceNm: number | null;
  query: string;
  now: Date;
  pinned: boolean;
  onTogglePin: () => void;
};

type MatchedTextProps = {
  text: string;
  query: string;
};

function MatchedText({ text, query }: MatchedTextProps) {
  const wanted = query.trim().toLowerCase();
  const at = wanted === "" ? -1 : text.toLowerCase().indexOf(wanted);

  if (at < 0) {
    return text;
  }

  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-[2px] bg-indigo-100 text-inherit dark:bg-indigo-500/40">
        {text.slice(at, at + wanted.length)}
      </mark>
      {text.slice(at + wanted.length)}
    </>
  );
}

function distanceFigure(here: boolean, distanceNm: number | null): ReactNode {
  if (here) {
    return <span className="font-semibold">Here</span>;
  }

  if (distanceNm === null) {
    return null;
  }

  return (
    <>
      {distanceNm.toLocaleString("en-US")}
      <span className="ms-1 text-xs font-normal text-gray-500 dark:text-gray-400">nm</span>
    </>
  );
}

export function AirportListRow({ airport, runways, here, distanceNm, query, now, pinned, onTogglePin }: Props) {
  return (
    <li className="group @container/row relative border-t border-gray-200 first:border-t-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/40">
      <Link
        to={`/airports-library/${airport.id}`}
        viewTransition
        className="flex min-h-15 items-center gap-3.5 py-2.5 ps-4 pe-14 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 @max-[32rem]/row:gap-2.5 @max-[32rem]/row:ps-3"
      >
        <AirportDiagramPlate
          shape={airport.shape}
          runways={runways}
          size={DiagramSize.Row}
          className="size-10 rounded-lg @max-[32rem]/row:hidden"
        />
        <span className="flex w-13 shrink-0 flex-col font-mono">
          <span className="text-base font-bold leading-5 text-gray-900 dark:text-white">
            <MatchedText text={airport.iataCode} query={query} />
          </span>
          <span className="text-xs font-medium leading-4 text-gray-600 dark:text-gray-400">
            <MatchedText text={airport.icaoCode} query={query} />
          </span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-px">
          <span className="truncate text-sm font-semibold text-gray-900 dark:text-white">
            <MatchedText text={airport.name} query={query} />
          </span>
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
            <CountryFlag code={airport.country.code} name={airport.country.name} />
            <span className="truncate">
              <MatchedText text={airport.city.name} query={query} />, {airport.country.name}
            </span>
          </span>
        </span>
        <span className="w-22 shrink-0 text-end font-mono text-xs text-gray-600 tabular-nums @max-[32rem]/row:hidden dark:text-gray-400">
          {dateToTimezoneTime(now, airport.timezone)} local
        </span>
        <span className="w-18 shrink-0 text-end font-mono text-sm font-medium text-gray-900 tabular-nums @max-[32rem]/row:w-auto @max-[32rem]/row:whitespace-nowrap dark:text-white">
          {distanceFigure(here, distanceNm)}
        </span>
      </Link>
      <PinToggle
        code={airport.iataCode}
        pinned={pinned}
        onToggle={onTogglePin}
        className="absolute end-3 top-1/2 -translate-y-1/2 @max-[32rem]/row:end-1"
      />
    </li>
  );
}
