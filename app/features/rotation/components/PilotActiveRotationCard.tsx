import { Button } from "flowbite-react";
import React from "react";
import { FaArrowRight } from "react-icons/fa6";
import { LuChevronRight } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { OperatorFin } from "~/features/operator/components/OperatorFin";
import type { Operator } from "~/features/operator/model/operator.model";
import { LegFlightPlanBadge, legPlanState } from "~/features/rotation/components/LegFlightPlanBadge";
import { RotationFigure, RotationFigureOf } from "~/features/rotation/components/RotationFigure";
import { RotationStatusBadge } from "~/features/rotation/components/RotationStatusBadge";
import { RotationTimelineChart } from "~/features/rotation/components/Timeline/RotationTimelineChart";
import { nextBlockEvent, rotationTotals } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import {
  legFlightPath,
  nextBlockEventOf,
  outToInLabel,
  rotationDates,
  rotationTransitionName,
  totalBlockLabel,
} from "~/features/rotation/model/mapper/rotationView.mapper";
import type { Rotation } from "~/features/rotation/model/rotation.model";
import type { TimedLeg } from "~/features/rotation/model/rotationTimeline.model";
import { durationMinutes, formatCompactDuration, formatDuration } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { Container } from "~/shared/ui/Layout/Container";
import { TINTED_CARD, TINTED_FOOTER, TINTED_OPENER } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  rotation: Rotation;
  legs: TimedLeg[];
  operator: Operator | null;
  now: Date;
  currentFlightId: string | null;
  sweep: boolean;
};

export function PilotActiveRotationCard({ rotation, legs, operator, now, currentFlightId, sweep }: Props) {
  const totals = rotationTotals(legs, now);
  const next = nextBlockEvent(legs);
  const nextEvent = next === null ? null : nextBlockEventOf(next);
  const nextPath = next === null ? null : legFlightPath(next);
  const isNotToday = nextEvent !== null && dateToIcaoDate(nextEvent.time) !== dateToIcaoDate(now);
  const countdown = nextEvent !== null && nextEvent.time > now ? durationMinutes(now, nextEvent.time) : null;
  const planState = next === null ? null : legPlanState(next.leg, currentFlightId);
  const nextNote = [
    ...(isNotToday && nextEvent !== null ? [dateToIcaoDate(nextEvent.time)] : []),
    ...(countdown === null ? [] : [`in ${formatCompactDuration(countdown)}`]),
  ].join(" · ");

  return (
    <Container padding="spacious" className={twMerge(TINTED_CARD, "gap-5")}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-center gap-3.5">
          {operator !== null && (
            <span className="size-9 shrink-0 sm:size-11">
              <OperatorFin operator={operator} />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xl font-bold text-gray-900 sm:text-2xl dark:text-white">
              <span className="min-w-0 break-words">{rotation.name}</span>
              <RotationStatusBadge status={rotation.status} size="sm" />
            </h2>
            <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-400">
              {operator?.shortName ?? "Rotation"} · {legs.length} {legs.length === 1 ? "leg" : "legs"} ·{" "}
              <span className="font-mono">{rotationDates(legs)}</span>
            </p>
          </div>
        </div>
        {next !== null && nextPath !== null && (
          <Button color="indigo" as={Link} to={nextPath} viewTransition className="relative z-[2] shrink-0">
            Open {next.leg.flightNumber}
            <FaArrowRight className="ml-2 inline" aria-hidden={true} />
          </Button>
        )}
      </div>

      <RotationTimelineChart
        legs={legs}
        now={now}
        size="hero"
        sweep={sweep}
        transitionName={rotationTransitionName(rotation.id)}
        className="relative z-[2]"
        legHref={(legId) => {
          const leg = legs.find((candidate) => candidate.leg.id === legId);
          return leg === undefined ? null : legFlightPath(leg);
        }}
      />

      <dl className="grid grid-cols-2 gap-x-5 gap-y-4 sm:flex sm:flex-wrap">
        <RotationFigure label="Legs flown">
          {totals.flownCount}
          <RotationFigureOf>of {totals.legCount}</RotationFigureOf>
        </RotationFigure>
        {totals.flownBlockMinutes > 0 ? (
          <RotationFigure label="Block time flown">
            {formatDuration(totals.flownBlockMinutes)}
            <RotationFigureOf>of {formatDuration(totals.blockMinutes)}</RotationFigureOf>
          </RotationFigure>
        ) : (
          <RotationFigure label={totalBlockLabel(legs)}>{formatDuration(totals.blockMinutes)}</RotationFigure>
        )}
        {totals.outToInMinutes !== null && (
          <RotationFigure label={outToInLabel(legs)}>{formatDuration(totals.outToInMinutes)}</RotationFigure>
        )}
        {nextEvent !== null && (
          <RotationFigure
            label={
              <>
                {nextEvent.label} · <span className="whitespace-nowrap font-mono">{nextEvent.route}</span>
              </>
            }
          >
            <FormattedIcaoTime date={nextEvent.time} />
            {nextNote !== "" && <RotationFigureOf>{nextNote}</RotationFigureOf>}
          </RotationFigure>
        )}
      </dl>

      <div className={twMerge(TINTED_FOOTER, "flex-wrap")}>
        {next === null && <span className="text-xs text-gray-600 dark:text-gray-400">Every leg is flown.</span>}
        {(planState === "ready" || planState === "missing") && <LegFlightPlanBadge state={planState} />}
        <Link to={`/rotations/${rotation.id}`} viewTransition className={TINTED_OPENER}>
          Rotation details
          <LuChevronRight className="size-3.5" aria-hidden={true} />
        </Link>
      </div>
    </Container>
  );
}
