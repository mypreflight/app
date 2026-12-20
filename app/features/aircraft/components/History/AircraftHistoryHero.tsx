import React, { useId } from "react";
import { LuChevronRight } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import {
  AircraftImage,
  aircraftArtBelowWheels,
  hasAircraftImage,
} from "~/features/aircraft/components/Aircraft/AircraftImage";
import { type AircraftHistoryEntry, AircraftWhereaboutsKind } from "~/features/aircraft/model/aircraftHistory.model";
import { flownOnOneDay } from "~/features/aircraft/model/calculation/aircraftHistory.calculation";
import { whereaboutsSummary } from "~/features/aircraft/model/mapper/aircraftHistory.mapper";
import { hasOperatorFin, OperatorFin } from "~/features/operator/components/OperatorFin";
import { skyPhaseAt } from "~/shared/lib/skyPhase";
import { formatDuration } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { HERO_FIGURE, ON_SKY_MUTED } from "~/shared/ui/Layout/skyBandLayout";

type Props = {
  entry: AircraftHistoryEntry;
};

type FigureProps = {
  label: string;
  value: string | null;
};

function Figure({ label, value }: FigureProps) {
  return (
    <div className="flex flex-col border-s border-indigo-900/15 px-5 first:border-s-0 first:ps-0 dark:border-indigo-200/20 @max-[560px]/hero:border-s-0 @max-[560px]/hero:px-0">
      <dt className={twMerge("order-last text-xs", ON_SKY_MUTED)}>{label}</dt>
      <dd className={twMerge(HERO_FIGURE, "text-2xl")}>{value ?? "–"}</dd>
    </div>
  );
}

type FlownDatesProps = {
  first: Date | null;
  last: Date | null;
};

function FlownDates({ first, last }: FlownDatesProps) {
  if (first === null || last === null) {
    return null;
  }
  if (flownOnOneDay(first, last)) {
    return <Figure label="Flown" value={dateToIcaoDate(first)} />;
  }
  return (
    <>
      <Figure label="First flown" value={dateToIcaoDate(first)} />
      <Figure label="Last flown" value={dateToIcaoDate(last)} />
    </>
  );
}

function localTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function AircraftHistoryHero({ entry }: Props) {
  const titleId = useId();
  const { airframe, whereabouts } = entry;
  const flights = entry.flights.length;

  return (
    <div className="@container/hero">
      <section
        aria-labelledby={titleId}
        data-sky={skyPhaseAt(localTimezone())}
        className="sky-band relative isolate flex flex-col rounded-2xl border border-indigo-300/60 dark:border-indigo-300/20"
      >
        <div className="relative flex min-h-48 flex-col px-10 pb-8 pt-8 pe-[min(54%,620px)] @max-[760px]/hero:items-center @max-[760px]/hero:px-6 @max-[760px]/hero:pt-7 @max-[760px]/hero:pb-0 @max-[760px]/hero:text-center">
          {hasAircraftImage(airframe.type) && (
            <div
              aria-hidden={true}
              style={aircraftArtBelowWheels(airframe.type)}
              className="pointer-events-none absolute bottom-0 end-8 w-[min(52%,600px)] select-none overflow-hidden @max-[760px]/hero:relative @max-[760px]/hero:end-auto @max-[760px]/hero:order-last @max-[760px]/hero:mt-4 @max-[760px]/hero:w-[min(100%,440px)]"
            >
              <AircraftImage
                type={airframe.type}
                name={airframe.name}
                size="hero"
                className="-mt-[8.44%] -mb-(--art-below-wheels) dark:brightness-90"
              />
            </div>
          )}
          <h2
            id={titleId}
            className="font-mono text-6xl font-bold tracking-tight text-gray-900 dark:text-white @max-[560px]/hero:text-5xl"
          >
            {entry.registration}
          </h2>
          <p className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">{airframe.name}</p>
          <p
            className={twMerge(
              "mt-1 flex min-w-0 max-w-full items-center gap-2 text-sm @max-[760px]/hero:justify-center",
              ON_SKY_MUTED,
            )}
          >
            {hasOperatorFin(entry.operator) && (
              <span aria-hidden={true} className="flex h-4 w-6 shrink-0 items-center justify-center">
                <OperatorFin operator={entry.operator} />
              </span>
            )}
            <span className="shrink-0">{entry.operator.shortName}</span>
            <span aria-hidden={true}>·</span>
            <span className="truncate" title={entry.livery}>
              {entry.livery}
            </span>
          </p>
          {!entry.isConfirmed && (
            <span className="mt-3 w-fit rounded-md bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200">
              Unconfirmed
            </span>
          )}
        </div>

        <div className="relative border-t border-indigo-900/15 px-10 pb-5 pt-4 dark:border-indigo-200/20 @max-[760px]/hero:px-6">
          <div
            aria-hidden={true}
            className="sky-band-clouds inset-x-0 bottom-[calc(100%+1px)] @max-[760px]/hero:[--sky-plane:none]"
          />
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 @max-[760px]/hero:justify-center">
            <dl className="flex flex-wrap gap-y-3 @max-[760px]/hero:justify-center @max-[560px]/hero:grid @max-[560px]/hero:grid-cols-2 @max-[560px]/hero:gap-x-8">
              <Figure label={flights === 1 ? "Flight" : "Flights"} value={flights.toLocaleString("en-US")} />
              <Figure label="Block time" value={entry.blockMinutes === 0 ? null : formatDuration(entry.blockMinutes)} />
              <FlownDates first={entry.firstFlown} last={entry.lastFlown} />
            </dl>
            <div className="flex flex-col items-end gap-1 text-end @max-[760px]/hero:items-center @max-[760px]/hero:text-center">
              <p className="max-w-sm text-sm text-gray-900 text-balance dark:text-white">
                {whereaboutsSummary(whereabouts)}
              </p>
              {whereabouts.kind === AircraftWhereaboutsKind.WithYou && (
                <Link
                  to={`/track/${whereabouts.flight.id}`}
                  viewTransition
                  className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-200"
                >
                  Open {whereabouts.flight.flightNumber}
                  <LuChevronRight aria-hidden={true} className="size-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
