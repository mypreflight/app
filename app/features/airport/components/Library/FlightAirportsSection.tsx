import React, { type ReactNode, useId, useMemo } from "react";
import { LuChevronRight } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { AirportDiagramPlate } from "~/features/airport/components/Library/AirportDiagramPlate";
import {
  LIBRARY_HEADING,
  LIBRARY_HEADING_ASIDE,
  LIBRARY_HEADING_ROW,
  LOCAL_TIME_REFRESH_MS,
} from "~/features/airport/components/Library/libraryLayout";
import { useAirportRunways } from "~/features/airport/hooks/useAirportRunways";
import { useStandCounts } from "~/features/airport/hooks/useStandCounts";
import { type DiagramRunway, DiagramSize } from "~/features/airport/model/airportDiagram.model";
import { LibraryFlightRole } from "~/features/airport/model/airportLibrary.model";
import { isAnchorAirport } from "~/features/airport/model/calculation/nearestAnchor.calculation";
import type { NearestAnchor } from "~/features/airport/model/nearestAirport.model";
import type { BlockEvent } from "~/features/flight/model/blockEvents.model";
import {
  offBlockEvent,
  onBlockEvent,
  resolveBlockEvents,
} from "~/features/flight/model/calculation/blockEvents.calculation";
import { type AirportOnFlight, AirportOnFlightType, type Flight } from "~/features/flight/model/flight.model";
import { blockEventLabel } from "~/features/flight/model/mapper/blockEvents.mapper";
import { groupRunwaysByPair } from "~/features/runway/model/calculation/runwayPairs.calculation";
import type { Runway } from "~/features/runway/model/runway.model";
import { toHuman } from "~/i18n/translate";
import { useNow } from "~/shared/hooks/useNow";
import { getUtcOffset } from "~/shared/lib/formatGeo";
import { formatCompactDuration, getTimeDifferenceInMinutes } from "~/shared/lib/time";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { dateToTimezoneTime } from "~/shared/ui/Date/FormattedTimezoneTime";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";
import { Container } from "~/shared/ui/Layout/Container";
import {
  TINTED_CARD,
  TINTED_FIGURE,
  TINTED_FOOTER,
  TINTED_MUTED,
  TINTED_OPENER,
  TINTED_TITLE,
} from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  flight: Flight;
  role: LibraryFlightRole;
  anchor: NearestAnchor | null;
  groundSince: Date | null;
};

const NO_RUNWAYS: DiagramRunway[] = [];

const HEADINGS: Record<LibraryFlightRole, string> = {
  [LibraryFlightRole.Current]: "Your flight",
  [LibraryFlightRole.Next]: "Next flight",
};

type AirportFiguresProps = {
  runways: Runway[] | undefined;
  standCount: number | undefined;
};

function AirportFigures({ runways, standCount }: AirportFiguresProps) {
  const longest = runways && runways.length > 0 ? Math.max(...runways.map(({ length }) => length)) : null;
  const figures = [
    { label: "Runways", value: runways ? groupRunwaysByPair(runways).length.toLocaleString("en-US") : "–", unit: null },
    {
      label: "Longest",
      value: longest === null ? "–" : longest.toLocaleString("en-US"),
      unit: longest === null ? null : "m",
    },
    { label: "Stands", value: standCount === undefined ? "–" : standCount.toLocaleString("en-US"), unit: null },
  ];

  return (
    <dl className="mt-auto flex flex-wrap gap-y-3 pt-4">
      {figures.map(({ label, value, unit }) => (
        <div
          key={label}
          className="flex flex-col-reverse gap-0.5 border-s border-gray-300 px-4 first:border-s-0 first:ps-0 dark:border-gray-700"
        >
          <dt className={twMerge(FIGURE_LABEL, "whitespace-nowrap")}>{label}</dt>
          <dd className={twMerge(TINTED_FIGURE, "whitespace-nowrap text-lg")}>
            {value}
            {unit && <span className="ms-1 text-xs font-medium text-gray-500 dark:text-gray-400">{unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

type LocalClockProps = {
  timezone: string;
  now: Date;
};

function LocalClock({ timezone, now }: LocalClockProps) {
  return (
    <span className={TINTED_MUTED}>
      Local <span className={twMerge(TINTED_FIGURE, "text-sm")}>{dateToTimezoneTime(now, timezone)}</span>{" "}
      {getUtcOffset(timezone, now).replace("-", "−")}
    </span>
  );
}

type BlockLineProps = {
  event: BlockEvent;
  now: Date;
  countdown: boolean;
};

function BlockLine({ event, now, countdown }: BlockLineProps) {
  const minutes = getTimeDifferenceInMinutes(now, event.time);

  return (
    <>
      {blockEventLabel(event)} <FormattedIcaoTime date={event.time} />
      {countdown && event.provenance !== "actual" && minutes > 0 && ` · in ${formatCompactDuration(minutes)}`}
    </>
  );
}

type FlightAirportCardProps = {
  airport: AirportOnFlight;
  runways: Runway[] | undefined;
  standCount: number | undefined;
  footer: ReactNode;
  now: Date;
};

function FlightAirportCard({ airport, runways, standCount, footer, now }: FlightAirportCardProps) {
  return (
    <Container padding="spacious" className={twMerge("@container/airport", TINTED_CARD)}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={TINTED_TITLE}>{toHuman.airport.onFlightType(airport.type)}</h3>
        <LocalClock timezone={airport.timezone} now={now} />
      </div>
      <div className="flex gap-5 @max-[30rem]/airport:flex-col">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-mono text-3xl font-bold leading-tight tracking-tight text-gray-900 dark:text-white">
            {airport.iataCode}
          </span>
          <span className="mt-1.5 text-base font-semibold text-gray-900 dark:text-white">{airport.name}</span>
          <span className={twMerge(TINTED_MUTED, "mt-0.5 flex min-w-0 items-center gap-1.5")}>
            <CountryFlag code={airport.country.code} name={airport.country.name} />
            <span className="truncate">
              {airport.city.name}, {airport.country.name}
            </span>
            <span className="shrink-0">
              · <span className="font-mono">{airport.icaoCode}</span>
            </span>
          </span>
          <AirportFigures runways={runways} standCount={standCount} />
        </div>
        <AirportDiagramPlate
          shape={airport.shape}
          runways={runways ?? NO_RUNWAYS}
          size={DiagramSize.Card}
          className="h-[150px] w-[220px] rounded-xl @max-[30rem]/airport:w-full"
        />
      </div>
      <div className={TINTED_FOOTER}>
        <span className={twMerge(TINTED_MUTED, "min-w-0")}>{footer}</span>
        <Link
          to={`/airports-library/${airport.id}`}
          viewTransition
          aria-label={`Airport details for ${airport.name}`}
          className={TINTED_OPENER}
        >
          Airport details
          <LuChevronRight aria-hidden={true} className="size-3.5" />
        </Link>
      </div>
    </Container>
  );
}

type AlternateAirportCardProps = {
  airport: AirportOnFlight;
  runways: Runway[] | undefined;
  now: Date;
};

function AlternateAirportCard({ airport, runways, now }: AlternateAirportCardProps) {
  return (
    <Link
      to={`/airports-library/${airport.id}`}
      viewTransition
      className={twMerge(
        "flex min-w-0 items-center rounded-2xl border border-gray-200 px-4 py-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-gray-800",
        TINTED_CARD,
        "gap-3",
      )}
    >
      <AirportDiagramPlate
        shape={airport.shape}
        runways={runways ?? NO_RUNWAYS}
        size={DiagramSize.Badge}
        className="size-12 rounded-[10px]"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={twMerge(TINTED_MUTED, "truncate")}>{toHuman.airport.onFlightType(airport.type)}</span>
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="font-mono text-lg font-bold text-gray-900 dark:text-white">{airport.iataCode}</span>
          <span className="truncate text-sm text-gray-900 dark:text-white">{airport.city.name}</span>
        </span>
      </span>
      <span className="ms-auto shrink-0 font-mono text-xs text-gray-600 tabular-nums dark:text-gray-400">
        {dateToTimezoneTime(now, airport.timezone)}
      </span>
    </Link>
  );
}

export function FlightAirportsSection({ flight, role, anchor, groundSince }: Props) {
  const titleId = useId();
  const now = useNow(LOCAL_TIME_REFRESH_MS);
  const airports = useMemo(() => flight.orderedAirports, [flight]);
  const departure = flight.departureAirport;
  const destination = flight.destinationAirport;
  const alternates = airports.filter(
    ({ type }) => type !== AirportOnFlightType.Departure && type !== AirportOnFlightType.Destination,
  );
  const runways = useAirportRunways(useMemo(() => airports.map(({ id }) => id), [airports]));
  const standCounts = useStandCounts(useMemo(() => [departure.id, destination.id], [departure.id, destination.id]));
  const events = useMemo(() => resolveBlockEvents(flight.timesheet), [flight.timesheet]);
  const waitingHere = groundSince !== null && isAnchorAirport(anchor, departure.id);
  const countdown = role === LibraryFlightRole.Current;

  return (
    <section aria-labelledby={titleId} className="@container/flight">
      <div className={LIBRARY_HEADING_ROW}>
        <h2 id={titleId} className={LIBRARY_HEADING}>
          {HEADINGS[role]}
        </h2>
        <span className="font-mono text-sm font-bold text-gray-900 dark:text-white">{flight.flightNumber}</span>
        <span className={LIBRARY_HEADING_ASIDE}>
          {departure.iataCode} → {destination.iataCode}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 @5xl/flight:grid-cols-2">
        <FlightAirportCard
          airport={departure}
          runways={runways.get(departure.id)}
          standCount={standCounts.get(departure.id)}
          now={now}
          footer={
            waitingHere && groundSince ? (
              <>
                You’re here, on the ground since <FormattedIcaoTime date={groundSince} />
              </>
            ) : (
              <BlockLine event={offBlockEvent(events)} now={now} countdown={countdown} />
            )
          }
        />
        <FlightAirportCard
          airport={destination}
          runways={runways.get(destination.id)}
          standCount={standCounts.get(destination.id)}
          now={now}
          footer={<BlockLine event={onBlockEvent(events)} now={now} countdown={countdown} />}
        />
      </div>
      {alternates.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-4 @xl/flight:grid-cols-2 @4xl/flight:grid-cols-3">
          {alternates.map((airport) => (
            <AlternateAirportCard key={airport.id} airport={airport} runways={runways.get(airport.id)} now={now} />
          ))}
        </div>
      )}
    </section>
  );
}
