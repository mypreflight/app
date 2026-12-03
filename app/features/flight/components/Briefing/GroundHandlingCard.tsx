import React from "react";
import {
  type GroundHandlingProgress,
  groundHandlingProgress,
  groundHandlingTitle,
  holdLabel,
  percentOf,
  showsPassengers,
} from "~/features/flight/lib/groundHandling";
import type { FlightServiceType, GroundHandling, GroundHandlingCount } from "~/features/flight/model";
import { useNow } from "~/shared/hooks/useNow";
import { durationMinutes, formatCompactDuration } from "~/shared/lib/time";
import { dateToIcaoTime, FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { StatBlock } from "~/shared/ui/Display/StatBlock";
import { CardHeader } from "~/shared/ui/Layout/CardHeader";
import { Container } from "~/shared/ui/Layout/Container";

const CLOCK_TICK_MS = 15_000;

type Props = {
  handling: GroundHandling;
  serviceType: FlightServiceType;
};

function ProgressSummary({
  progress,
  handling,
  now,
}: {
  progress: GroundHandlingProgress;
  handling: GroundHandling;
  now: Date;
}) {
  switch (progress.kind) {
    case "estimate":
      return (
        <StatBlock
          label="Estimated finish"
          value={<FormattedIcaoTime date={progress.at} />}
          meta={`in ${formatCompactDuration(durationMinutes(now, progress.at))}`}
        />
      );
    case "estimating":
      return <StatBlock label="Estimated finish" value="Estimating" mono={false} meta="From the progress so far" />;
    case "finishingUp":
      return (
        <StatBlock
          label="Estimated finish"
          value="Finishing up"
          mono={false}
          meta="Everything is counted. GSX hasn't finished yet."
        />
      );
    case "requested":
      return (
        <StatBlock label="Status" value="Requested in GSX" mono={false} meta="Waiting for the ground crew to start" />
      );
    case "stale":
      return (
        <StatBlock
          label="Last update"
          value={<FormattedIcaoTime date={progress.lastSeenAt} />}
          meta="No update from GSX since then, so there's no estimate"
        />
      );
    case "completed":
      return (
        <StatBlock
          label="Finished"
          value={<FormattedIcaoTime date={progress.at} />}
          meta={`Took ${formatCompactDuration(durationMinutes(handling.startedAt, progress.at))}`}
        />
      );
    case "bypassed":
      return (
        <StatBlock
          label="Stopped in GSX"
          value={<FormattedIcaoTime date={progress.lastSeenAt} />}
          meta="Before it finished. These are the last counts."
        />
      );
  }
}

function ProgressBar({ label, percent }: { label: string; percent: number }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"
    >
      <div className="h-full rounded-full bg-indigo-500 dark:bg-indigo-400" style={{ width: `${percent}%` }} />
    </div>
  );
}

function CountRow({
  label,
  figure,
  detail,
  percent,
}: {
  label: string;
  figure: React.ReactNode;
  detail?: string;
  percent: number;
}) {
  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-gray-700 dark:text-gray-200">{label}</span>
        <span className="font-mono text-sm font-bold tabular-nums text-gray-900 dark:text-white">{figure}</span>
      </div>
      <ProgressBar label={label} percent={percent} />
      {detail !== undefined && <span className="text-xs tabular-nums text-gray-500 dark:text-gray-400">{detail}</span>}
    </li>
  );
}

function CountFigure({ count, unit }: { count: GroundHandlingCount; unit: string }) {
  return (
    <>
      {count.done}
      <span className="font-normal text-gray-500 dark:text-gray-400">/{count.total}</span>
      {unit !== "" && <span className="ms-1 text-xs font-normal text-gray-500 dark:text-gray-400">{unit}</span>}
    </>
  );
}

function trackEstimate(count: GroundHandlingCount): string | null {
  if (count.estimatedDoneAt === null || count.done >= count.total) {
    return null;
  }

  return `Done about ${dateToIcaoTime(count.estimatedDoneAt)}Z`;
}

function trackDetail(parts: (string | null)[]): string | undefined {
  const shown = parts.filter((part): part is string => part !== null);

  return shown.length === 0 ? undefined : shown.join(" · ");
}

export function GroundHandlingCard({ handling, serviceType }: Props) {
  const now = useNow(CLOCK_TICK_MS);
  const progress = groundHandlingProgress(handling, serviceType, now);
  const live = progress.kind === "estimate" || progress.kind === "estimating";
  const passengers = showsPassengers(serviceType) ? handling.passengers : null;
  const estimateOf = (count: GroundHandlingCount) => (live ? trackEstimate(count) : null);
  const hasCounts = passengers !== null || handling.bagsPercent !== null || handling.holds.length > 0;

  return (
    <Container
      padding="condensed"
      header={
        <CardHeader
          title={groundHandlingTitle(handling.service, serviceType)}
          actions={<span className="text-xs text-gray-500 dark:text-gray-400">As counted by GSX</span>}
        />
      }
    >
      <ProgressSummary progress={progress} handling={handling} now={now} />

      {hasCounts && (
        <ul className="flex flex-col gap-3">
          {passengers !== null && (
            <CountRow
              label="Passengers"
              figure={<CountFigure count={passengers} unit="" />}
              detail={trackDetail([estimateOf(passengers)])}
              percent={percentOf(passengers)}
            />
          )}
          {handling.bagsPercent !== null && (
            <CountRow
              label="Bags"
              figure={
                <>
                  {handling.bagsPercent}
                  <span className="ms-0.5 text-xs font-normal text-gray-500 dark:text-gray-400">%</span>
                </>
              }
              percent={Math.min(100, Math.max(0, handling.bagsPercent))}
            />
          )}
          {handling.holds.map((hold) => (
            <CountRow
              key={hold.hold}
              label={holdLabel(hold)}
              figure={<CountFigure count={hold} unit={hold.unit} />}
              detail={trackDetail([
                hold.trip !== null && hold.trips !== null ? `Trip ${hold.trip} of ${hold.trips}` : null,
                estimateOf(hold),
              ])}
              percent={percentOf(hold)}
            />
          ))}
        </ul>
      )}
    </Container>
  );
}
