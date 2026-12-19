import React, { memo, type ReactNode } from "react";
import { FaArrowRight } from "react-icons/fa";
import { Link } from "react-router";
import { AircraftImage, hasAircraftImage } from "~/features/aircraft/components/Aircraft/AircraftImage";
import {
  type AircraftHistoryEntry,
  type AircraftHistoryRoute,
  type AircraftWhereabouts,
  AircraftWhereaboutsKind,
  CARD_ROUTES_SHOWN,
} from "~/features/aircraft/model/aircraftHistory.model";
import {
  aircraftHistoryPath,
  whereaboutsSummary,
  withYouState,
} from "~/features/aircraft/model/mapper/aircraftHistory.mapper";
import { formatDuration } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

type Props = {
  entry: AircraftHistoryEntry;
};

type FigureProps = {
  label: string;
  value: string | null;
  missing?: string;
};

function Figure({ label, value, missing }: FigureProps) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="order-last text-xs text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="font-mono text-lg font-semibold tabular-nums text-gray-900 dark:text-white">
        {value ?? (
          <>
            <span aria-hidden={true} className="text-gray-400 dark:text-gray-500">
              –
            </span>
            {missing !== undefined && <span className="sr-only">{missing}</span>}
          </>
        )}
      </dd>
    </div>
  );
}

type RoutesProps = {
  routes: AircraftHistoryRoute[];
};

function Routes({ routes }: RoutesProps) {
  const shown = routes.slice(0, CARD_ROUTES_SHOWN);
  const more = routes.length - shown.length;

  return (
    <ul
      aria-label="Routes flown"
      className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-gray-700 dark:text-gray-300"
    >
      {shown.map((route) => (
        <li key={route.key} className="flex shrink-0 items-center gap-1">
          {route.from.iataCode}
          <FaArrowRight aria-hidden={true} size={9} className="shrink-0 text-gray-500 dark:text-gray-400" />
          <span className="sr-only">to</span>
          {route.to.iataCode}
        </li>
      ))}
      {more > 0 && (
        <li className="font-sans text-gray-500 dark:text-gray-400">
          {more === 1 ? "and 1 more route" : `and ${more} more routes`}
        </li>
      )}
    </ul>
  );
}

type WhereaboutsProps = {
  whereabouts: AircraftWhereabouts;
};

type CodeProps = {
  children: ReactNode;
};

function Code({ children }: CodeProps) {
  return <b className="font-mono font-bold text-gray-900 dark:text-white">{children}</b>;
}

function Whereabouts({ whereabouts }: WhereaboutsProps) {
  switch (whereabouts.kind) {
    case AircraftWhereaboutsKind.WithYou:
      return (
        <>
          <span>
            With you on <Code>{whereabouts.flight.flightNumber}</Code>
          </span>
          <span className="flex items-center gap-1.5 font-medium text-indigo-700 dark:text-indigo-300">
            <span aria-hidden={true} className="size-1.5 rounded-full bg-indigo-600 dark:bg-indigo-300" />
            {withYouState(whereabouts.flight)}
          </span>
        </>
      );
    case AircraftWhereaboutsKind.WhereYouLeftIt:
      return (
        <>
          <span>
            Now at <Code>{whereabouts.airport.iataCode}</Code>
          </span>
          <span>Where you left it</span>
        </>
      );
    case AircraftWhereaboutsKind.Moved:
      return (
        <>
          <span>
            Now at <Code>{whereabouts.airport.iataCode}</Code>
          </span>
          <span>
            Left at{" "}
            <span className="font-mono text-gray-700 dark:text-gray-300">
              {whereabouts.leftAt.iataCode}
              {whereabouts.leftOn !== null && ` ${dateToIcaoDate(whereabouts.leftOn)}`}
            </span>
          </span>
        </>
      );
    case AircraftWhereaboutsKind.Unknown:
      return (
        <>
          <span>Location not recorded</span>
          {whereabouts.leftAt !== null && (
            <span>
              Left at <span className="font-mono text-gray-700 dark:text-gray-300">{whereabouts.leftAt.iataCode}</span>
            </span>
          )}
        </>
      );
  }
}

export const AircraftHistoryCard = memo(function AircraftHistoryCard({ entry }: Props) {
  const { airframe } = entry;
  const flights = entry.flights.length;
  const hasArt = hasAircraftImage(airframe.type);

  return (
    <article className="group relative flex min-w-0 flex-col rounded-2xl border border-gray-200 bg-linear-180 from-white to-indigo-50/60 px-4 pb-3 transition-colors hover:border-gray-300 has-[a:focus-visible]:border-indigo-400 motion-reduce:transition-none dark:border-gray-800 dark:from-gray-900 dark:to-indigo-950/40 dark:hover:border-gray-700">
      <div aria-hidden={true} className="relative -mx-1 h-[91px]">
        <div className="absolute inset-x-0 bottom-0 top-[46px] rounded-xl bg-indigo-100 dark:bg-indigo-500/15" />
        {hasArt ? (
          <div className="absolute bottom-2 left-1/2 w-[min(100%-1.5rem,14rem)] -translate-x-1/2 overflow-hidden transition-transform duration-300 ease-out group-hover:-translate-y-[3px] group-has-[a:focus-visible]:-translate-y-[3px] motion-reduce:transition-none">
            <AircraftImage
              type={airframe.type}
              name={airframe.name}
              className="-mt-[8.44%] -mb-[12.94%] dark:brightness-90"
            />
          </div>
        ) : (
          <span className="absolute inset-x-0 bottom-0 top-[46px] flex items-center justify-center font-mono text-xl font-bold tracking-wider text-indigo-400 dark:text-indigo-300/70">
            {airframe.type}
          </span>
        )}
      </div>

      <h3 className="mt-2.5 truncate font-mono text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
        <Link
          to={aircraftHistoryPath(entry.id)}
          viewTransition
          aria-label={`${entry.registration}, ${airframe.name}. ${whereaboutsSummary(entry.whereabouts)}`}
          className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:text-indigo-700 focus-visible:text-indigo-700 dark:group-hover:text-indigo-300 dark:focus-visible:text-indigo-300"
        >
          {entry.registration}
        </Link>
      </h3>
      <p className="flex min-w-0 items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
        <span className="truncate">{airframe.name}</span>
        {!entry.isConfirmed && (
          <span className="shrink-0 rounded-md bg-yellow-100 px-1.5 py-px text-xs font-medium text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200">
            Unconfirmed
          </span>
        )}
      </p>
      <p className="truncate text-xs text-gray-500 dark:text-gray-400" title={entry.livery}>
        {entry.livery}
      </p>

      <Routes routes={entry.routes} />

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-gray-200 pt-2.5 dark:border-gray-800">
        <Figure label={flights === 1 ? "Flight" : "Flights"} value={flights.toLocaleString("en-US")} />
        <Figure
          label="Block time"
          value={entry.blockMinutes === 0 ? null : formatDuration(entry.blockMinutes)}
          missing="not recorded yet"
        />
        <Figure
          label="First flown"
          value={entry.firstFlown === null ? null : dateToIcaoDate(entry.firstFlown)}
          missing="not yet off block"
        />
        <Figure
          label="Last flown"
          value={entry.lastFlown === null ? null : dateToIcaoDate(entry.lastFlown)}
          missing="not yet off block"
        />
      </dl>

      <p className="mt-2.5 flex min-w-0 items-center justify-between gap-3 border-t border-gray-200 pt-2.5 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
        <Whereabouts whereabouts={entry.whereabouts} />
      </p>
    </article>
  );
});
