import { Badge } from "flowbite-react";
import React from "react";
import { twMerge } from "tailwind-merge";
import { LegFlightNumber } from "~/features/rotation/components/LegFlightNumber";
import { LegFlightPlanBadge, legPlanState } from "~/features/rotation/components/LegFlightPlanBadge";
import {
  combinedProvenance,
  punctualityMinutes,
} from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import { blockEventLabel } from "~/features/rotation/model/mapper/rotationView.mapper";
import { CERTAINTY_PREFIX, type LegTime, type TimedLeg } from "~/features/rotation/model/rotationTimeline.model";
import { durationMinutes, formatCompactDuration } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_FIGURE, TINTED_MUTED, TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

function dayAfter(time: Date, start: Date): number {
  return Math.round(
    (Date.UTC(time.getUTCFullYear(), time.getUTCMonth(), time.getUTCDate()) -
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate())) /
      86_400_000,
  );
}

function punctualityText(minutes: number): string {
  return minutes < 0 ? `${Math.abs(minutes)} min early` : `+${minutes} min late`;
}

type PunctualityProps = {
  time: LegTime;
};

function PunctualityBadge({ time }: PunctualityProps) {
  const minutes = punctualityMinutes(time);

  if (minutes === null) {
    return null;
  }

  if (minutes === 0) {
    return <Badge color="success">On time</Badge>;
  }

  return <Badge color={minutes < 0 ? "success" : "warning"}>{punctualityText(minutes)}</Badge>;
}

type TimeFigureProps = {
  event: string;
  time: LegTime;
  start: Date;
};

function TimeFigure({ event, time, start }: TimeFigureProps) {
  const days = dayAfter(time.time, start);
  const moved = time.provenance !== "scheduled" && time.time.getTime() !== time.scheduled.getTime();

  return (
    <div className="min-w-0">
      <dt className={FIGURE_LABEL}>{blockEventLabel(event, time.provenance)}</dt>
      <dd className="mt-0.5 font-mono text-lg font-bold leading-6 text-gray-900 tabular-nums dark:text-white">
        <FormattedIcaoTime date={time.time} />
        {days > 0 && <sup className="ms-0.5 text-xs font-semibold text-gray-500 dark:text-gray-400">+{days}</sup>}
      </dd>
      {moved && (
        <dd className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
          Sched. <FormattedIcaoTime date={time.scheduled} />
        </dd>
      )}
    </div>
  );
}

type BlockFigureProps = {
  leg: TimedLeg;
};

function BlockFigure({ leg }: BlockFigureProps) {
  const provenance = combinedProvenance(leg.offBlock.provenance, leg.onBlock.provenance);
  const moved = provenance !== "scheduled" && leg.blockMinutes !== leg.leg.blockTime;

  return (
    <div className="min-w-0">
      <dt className={FIGURE_LABEL}>{blockEventLabel("block", provenance)}</dt>
      <dd className="mt-0.5 font-mono text-lg font-bold leading-6 text-gray-900 tabular-nums dark:text-white">
        {formatCompactDuration(leg.blockMinutes)}
      </dd>
      {moved && (
        <dd className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
          Sched. <span className="font-mono tabular-nums">{formatCompactDuration(leg.leg.blockTime)}</span>
        </dd>
      )}
    </div>
  );
}

type LegRowProps = {
  timed: TimedLeg;
  currentFlightId: string | null;
  highlighted: boolean;
  onHighlight: (legId: string | null) => void;
};

function LegRow({ timed, currentFlightId, highlighted, onHighlight }: LegRowProps) {
  const { leg, stage } = timed;
  const isCancelled = stage === "cancelled";

  return (
    <li
      onMouseEnter={() => onHighlight(leg.id)}
      onMouseLeave={() => onHighlight(null)}
      onFocus={() => onHighlight(leg.id)}
      onBlur={() => onHighlight(null)}
      className={twMerge(
        "px-3 py-3.5 transition-colors sm:px-4",
        highlighted && "bg-indigo-50/70 dark:bg-indigo-950/30",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <p className={twMerge("flex min-w-0 items-baseline gap-2.5", isCancelled && "opacity-70")}>
          <LegFlightNumber leg={leg} className="text-lg" />
          <span
            className={twMerge(
              "font-mono text-lg font-bold text-gray-900 dark:text-white",
              isCancelled && "line-through decoration-gray-400",
            )}
          >
            {leg.departure.iataCode} → {leg.arrival.iataCode}
          </span>
          <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
            {dateToIcaoDate(timed.offBlock.time)}
          </span>
        </p>
        {stage === "flown" ? (
          <PunctualityBadge time={timed.onBlock} />
        ) : (
          <span className="flex items-center gap-1.5">
            {stage === "flying" && <PunctualityBadge time={timed.offBlock} />}
            <LegFlightPlanBadge state={isCancelled ? "cancelled" : legPlanState(leg, currentFlightId)} />
          </span>
        )}
      </div>
      <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
        {leg.departure.name} → {leg.arrival.name}
      </p>
      {!isCancelled && (
        <dl className="mt-3 grid grid-cols-3 gap-4">
          <TimeFigure event="off-block" time={timed.offBlock} start={timed.offBlock.time} />
          <TimeFigure event="on-block" time={timed.onBlock} start={timed.offBlock.time} />
          <BlockFigure leg={timed} />
        </dl>
      )}
    </li>
  );
}

type GroundRowProps = {
  before: TimedLeg;
  after: TimedLeg;
};

function GroundRow({ before, after }: GroundRowProps) {
  const minutes = durationMinutes(before.onBlock.time, after.offBlock.time);
  const scheduled = durationMinutes(before.leg.onBlockTime, after.leg.offBlockTime);
  const atStation = before.leg.arrival.id === after.leg.departure.id;
  const provenance = combinedProvenance(before.onBlock.provenance, after.offBlock.provenance);

  return (
    <li className="flex items-center gap-3 bg-gray-50/70 px-3 py-2 text-xs sm:px-4 text-gray-600 dark:bg-gray-800/40 dark:text-gray-400">
      <span aria-hidden={true} className="h-1.5 w-6 shrink-0 rounded-full bg-gray-200 dark:bg-gray-700" />
      <span className="min-w-0">
        {atStation ? (
          <>
            On the ground at{" "}
            <b className="font-mono font-bold text-gray-900 dark:text-white">{before.leg.arrival.iataCode}</b>
          </>
        ) : (
          "Between legs"
        )}{" "}
        · {CERTAINTY_PREFIX[provenance]}
        <span className="font-mono font-bold text-gray-900 tabular-nums dark:text-white">
          {formatCompactDuration(minutes)}
        </span>
        {provenance !== "scheduled" && minutes !== scheduled && (
          <>
            {" "}
            · Sched. <span className="font-mono tabular-nums">{formatCompactDuration(scheduled)}</span>
          </>
        )}
      </span>
    </li>
  );
}

type Props = {
  legs: TimedLeg[];
  currentFlightId: string | null;
  highlightedLegId: string | null;
  onHighlight: (legId: string | null) => void;
  className?: string;
};

export function PilotRotationLegs({ legs, currentFlightId, highlightedLegId, onHighlight, className }: Props) {
  const flown = legs.filter((leg) => leg.stage === "flown").length;

  return (
    <TintedCard
      title="Legs"
      className={className}
      aside={
        <span className={TINTED_MUTED}>
          <span className={twMerge(TINTED_FIGURE, "text-xs")}>{flown}</span> of{" "}
          <span className={twMerge(TINTED_FIGURE, "text-xs")}>{legs.length}</span> flown
        </span>
      }
    >
      <ol className={twMerge(TINTED_TILE, "divide-y divide-gray-200/80 overflow-hidden dark:divide-gray-800")}>
        {legs.map((timed, index) => {
          const previous = index > 0 ? legs[index - 1] : null;
          const showGround = previous !== null && previous.stage !== "cancelled" && timed.stage !== "cancelled";

          return (
            <React.Fragment key={timed.leg.id}>
              {showGround && <GroundRow before={previous} after={timed} />}
              <LegRow
                timed={timed}
                currentFlightId={currentFlightId}
                highlighted={highlightedLegId === timed.leg.id}
                onHighlight={onHighlight}
              />
            </React.Fragment>
          );
        })}
      </ol>
    </TintedCard>
  );
}
