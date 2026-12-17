import React, { useMemo, useRef } from "react";
import { twMerge } from "tailwind-merge";
import type { Flight } from "~/features/flight/model/flight.model";
import { MoonTripTile } from "~/features/stats/components/Dashboard/MoonTripTile";
import { WeekTimeline } from "~/features/stats/components/Dashboard/WeekTimeline";
import { useStatsSummary } from "~/features/stats/hooks/useStatsSummary";
import { activityTimeline } from "~/features/stats/model/calculation/activityTimeline.calculation";
import type { StatsSummary } from "~/features/stats/model/stats.model";
import { useFirstSight } from "~/shared/hooks/useFirstSight";
import { padZero } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { TintedCard, TintedCardOpener } from "~/shared/ui/Layout/TintedCard";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

const WEEK = 7;
const MINUTES_A_DAY = 1440;
const BIG_UNIT = "mx-1.5 text-2xl font-normal tracking-normal text-gray-500 last:me-0 dark:text-gray-400";
const BLOCK = "rounded bg-gray-200 dark:bg-gray-700";

function daysGateToGate(minutes: number): string | null {
  const days = Math.floor(minutes / MINUTES_A_DAY);

  if (days === 0) {
    return null;
  }

  return days === 1 ? "A whole day, gate to gate" : `${days.toLocaleString("en-US")} days, gate to gate`;
}

type FigureProps = {
  label: string;
  value: string;
  unit?: string;
};

function Figure({ label, value, unit }: FigureProps) {
  return (
    <div className="flex flex-col-reverse gap-1 border-s border-gray-200 px-5 first:border-0 first:ps-0 @max-[479px]/activity:nth-3:border-0 @max-[479px]/activity:nth-3:ps-0 dark:border-gray-800">
      <dt className="whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="whitespace-nowrap font-mono text-xl font-bold tabular-nums text-gray-900 dark:text-white">
        {value}
        {unit !== undefined && (
          <span className="ms-0.5 text-xs font-normal text-gray-500 dark:text-gray-400">{unit}</span>
        )}
      </dd>
    </div>
  );
}

type LeadProps = {
  summary: StatsSummary;
};

function Lead({ summary }: LeadProps) {
  const { totals, records, geography } = summary;
  const gateToGate = daysGateToGate(totals.blockMinutes);

  return (
    <div className="flex min-w-0 flex-col px-1 pt-1.5">
      <FigureLabel>Total block time</FigureLabel>
      <span className="mt-2.5 whitespace-nowrap font-mono text-6xl font-bold leading-none tracking-tight tabular-nums text-gray-900 @min-[640px]/activity:text-7xl dark:text-white">
        {Math.floor(totals.blockMinutes / 60).toLocaleString("en-US")}
        <span className={BIG_UNIT}>h</span>
        {padZero(totals.blockMinutes % 60)}
        <span className={BIG_UNIT}>m</span>
      </span>
      {gateToGate !== null && <span className="mt-3 text-sm text-indigo-700 dark:text-indigo-300">{gateToGate}</span>}
      <span className={twMerge(TINTED_MUTED, "mt-0.5 text-sm")}>
        {records.firstFlightAt === null ? (
          "The count starts with your first flight."
        ) : (
          <>
            Since your first flight on{" "}
            <span className="font-mono">{dateToIcaoDate(new Date(records.firstFlightAt))}</span>
          </>
        )}
      </span>
      <dl className="mt-auto grid grid-cols-2 gap-y-3.5 pt-6 @min-[480px]/activity:flex @min-[480px]/activity:flex-wrap">
        <Figure label="Flights" value={totals.flights.toLocaleString("en-US")} />
        <Figure
          label="Fuel burned"
          value={(totals.fuelBurned / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}
          unit="t"
        />
        <Figure label="Airports" value={geography.airports.toLocaleString("en-US")} />
        <Figure label="Countries" value={geography.countries.toLocaleString("en-US")} />
      </dl>
    </div>
  );
}

function LeadLoader() {
  return (
    <div className="flex animate-pulse flex-col gap-3 px-1 pt-1.5 motion-reduce:animate-none" aria-hidden={true}>
      <div className={`h-3 w-24 ${BLOCK}`} />
      <div className={`h-16 w-64 ${BLOCK}`} />
      <div className={`h-3.5 w-40 ${BLOCK}`} />
      <div className="mt-auto flex gap-5 pt-6">
        {["flights", "fuel", "airports", "countries"].map((figure) => (
          <div key={figure} className={`h-10 w-16 ${BLOCK}`} />
        ))}
      </div>
    </div>
  );
}

type Props = {
  flights: Flight[];
  currentFlight: Flight | null;
  loadingFlights: boolean;
  failedFlights: boolean;
};

export function RecentActivityBox({ flights, currentFlight, loadingFlights, failedFlights }: Props) {
  const { summary, loading, failed } = useStatsSummary();
  const sightRef = useRef<HTMLDivElement>(null);
  const seen = useFirstSight(sightRef);
  const timeline = useMemo(() => activityTimeline(flights, currentFlight, new Date(), WEEK), [flights, currentFlight]);

  return (
    <TintedCard
      title="Your activity"
      className="@container/activity"
      opener={<TintedCardOpener to="/stats">Statistics</TintedCardOpener>}
    >
      <div ref={sightRef} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 items-stretch gap-3 @min-[880px]/activity:grid-cols-[minmax(0,1fr)_minmax(0,540px)]">
          {loading ? (
            <LeadLoader />
          ) : failed || summary === null ? (
            <p className={twMerge(TINTED_MUTED, "px-1 pt-1.5")}>
              Your totals could not be loaded. Reload the page to try again.
            </p>
          ) : (
            <Lead summary={summary} />
          )}
          {summary !== null && <MoonTripTile distanceNm={summary.totals.distanceNm} reveal={seen} />}
        </div>
        <WeekTimeline timeline={timeline} loading={loadingFlights} failed={failedFlights} reveal={seen} />
      </div>
    </TintedCard>
  );
}
