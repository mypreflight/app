import React, { type ReactNode } from "react";
import { Link } from "react-router";
import { PinToggle } from "~/features/airport/components/Library/PinToggle";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { ClosestAirport } from "~/features/airport/model/calculation/closestAirports.calculation";
import { plain } from "~/shared/lib/plainText";
import { dateToTimezoneTime } from "~/shared/ui/Date/FormattedTimezoneTime";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";

type Props = {
  airport: AirportMarker;
  diagram: ReactNode;
  here: boolean;
  distanceNm: number | null;
  query: string;
  /** Where one of its codes differs from what was typed, when the row is a suggestion. */
  closest?: Pick<ClosestAirport, "code" | "letter">;
  now: Date;
  pinned: boolean;
  onTogglePin: () => void;
};

type MatchedTextProps = {
  text: string;
  query: string;
};

function MatchedText({ text, query }: MatchedTextProps) {
  const wanted = plain(query.trim());
  const searched = plain(text);
  /** A letter spelled with two, such as ß, moves every letter after it, so nothing is marked then. */
  const at = wanted === "" || searched.length !== text.length ? -1 : searched.indexOf(wanted);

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

type CodeProps = Pick<Props, "query" | "closest"> & {
  code: string;
};

/** In a suggestion the letter that differs from what was typed stands out. */
function AirportCode({ code, query, closest }: CodeProps) {
  if (closest === undefined || closest.letter === null || closest.code !== code) {
    return <MatchedText text={code} query={query} />;
  }

  const { letter } = closest;

  return (
    <span className="font-normal text-gray-500 dark:text-gray-400">
      {code.slice(0, letter)}
      <b className="font-bold text-gray-900 dark:text-white">{code[letter]}</b>
      {code.slice(letter + 1)}
    </span>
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

export function AirportListRow({
  airport,
  diagram,
  here,
  distanceNm,
  query,
  closest,
  now,
  pinned,
  onTogglePin,
}: Props) {
  return (
    <li className="group @container/row relative border-t border-gray-200 first:border-t-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/40">
      <Link
        to={`/airports-library/${airport.id}`}
        viewTransition
        className="flex min-h-15 items-center gap-3.5 py-2.5 ps-4 pe-14 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 @max-[32rem]/row:gap-2.5 @max-[32rem]/row:ps-3"
      >
        {diagram}
        <span className="flex w-13 shrink-0 flex-col font-mono">
          <span className="text-base font-bold leading-5 text-gray-900 dark:text-white">
            <AirportCode code={airport.iataCode} query={query} closest={closest} />
          </span>
          <span className="text-xs font-medium leading-4 text-gray-600 dark:text-gray-400">
            <AirportCode code={airport.icaoCode} query={query} closest={closest} />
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
