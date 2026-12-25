import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";
import type { AirportMarker } from "~/features/airport";
import type { Operator } from "~/features/operator";
import { OperatorFin } from "~/features/operator/components/OperatorFin";
import { PilotRotationCancellation } from "~/features/rotation/components/PilotRotationCancellation";
import { PilotRotationLegs } from "~/features/rotation/components/PilotRotationLegs";
import { RotationFigure, RotationFigureOf } from "~/features/rotation/components/RotationFigure";
import { RotationStatusBadge } from "~/features/rotation/components/RotationStatusBadge";
import { PilotRotationRoute } from "~/features/rotation/components/Route/PilotRotationRoute";
import { RotationTimelineChart } from "~/features/rotation/components/Timeline/RotationTimelineChart";
import {
  rotationDistanceNm,
  routeAirports,
  routeTracks,
} from "~/features/rotation/model/calculation/rotationRoute.calculation";
import { rotationTotals, timeLegs } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import {
  legFlightPath,
  outToInLabel,
  rotationJourney,
  rotationTransitionName,
  totalBlockLabel,
} from "~/features/rotation/model/mapper/rotationView.mapper";
import type { Rotation } from "~/features/rotation/model/rotation.model";
import type { FlownLegs, LegInProgress } from "~/features/rotation/model/rotationTimeline.model";
import { formatDuration } from "~/shared/lib/time";
import { Container } from "~/shared/ui/Layout/Container";
import { TINTED_CARD, TINTED_STILL } from "~/shared/ui/Layout/tintedCardLayout";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

type Props = {
  rotation: Rotation;
  airports: AirportMarker[];
  operator: Operator | null;
  flown: FlownLegs;
  inProgress: LegInProgress | null;
  now: Date;
};

const NUMBER = new Intl.NumberFormat("en-GB");

export function PilotRotationDetails({ rotation, airports, operator, flown, inProgress, now }: Props) {
  const navigate = useNavigate();
  const [highlightedLegId, setHighlightedLegId] = useState<string | null>(null);
  const airportsById = useMemo(() => new Map(airports.map((airport) => [airport.id, airport])), [airports]);
  const legs = useMemo(() => timeLegs(rotation, flown, inProgress), [rotation, flown, inProgress]);
  const tracks = useMemo(() => routeTracks(legs, airportsById), [legs, airportsById]);
  const stops = useMemo(() => routeAirports(legs, airportsById), [legs, airportsById]);
  const totals = rotationTotals(legs, now);
  const distance = rotationDistanceNm(legs, airportsById);
  const pathOf = (legId: string) => {
    const leg = legs.find((candidate) => candidate.leg.id === legId);
    return leg === undefined ? null : legFlightPath(leg);
  };
  const openLeg = (legId: string) => {
    const path = pathOf(legId);
    if (path !== null) navigate(path, { viewTransition: true });
  };

  return (
    <div className="flex flex-col gap-4 pb-6">
      <PageHeader crumbs={[{ label: "Rotations", to: "/rotations" }, { label: rotation.name }]} />

      <Container padding="spacious" className={twMerge(TINTED_CARD, TINTED_STILL, "gap-6")}>
        <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
          <div className="flex min-w-0 items-center gap-4">
            {operator !== null && (
              <span className="size-10 shrink-0 sm:size-14">
                <OperatorFin operator={operator} />
              </span>
            )}
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">
                <span className="min-w-0 break-words">{rotation.name}</span>
                <RotationStatusBadge status={rotation.status} size="sm" />
              </h1>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                {operator !== null && <>{operator.shortName} · </>}
                {rotationJourney(legs, airportsById)}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-5 gap-y-4 sm:flex sm:flex-wrap">
            <RotationFigure label="Legs flown">
              {totals.flownCount}
              <RotationFigureOf>of {totals.legCount}</RotationFigureOf>
            </RotationFigure>
            <RotationFigure
              label={
                totals.blockMinutes === totals.scheduledBlockMinutes
                  ? totalBlockLabel(legs)
                  : `${totalBlockLabel(legs)} · Sched. ${formatDuration(totals.scheduledBlockMinutes)}`
              }
            >
              {formatDuration(totals.blockMinutes)}
            </RotationFigure>
            {totals.outToInMinutes !== null && (
              <RotationFigure label={outToInLabel(legs)}>{formatDuration(totals.outToInMinutes)}</RotationFigure>
            )}
            {distance !== null && (
              <RotationFigure label="Great-circle distance">
                {NUMBER.format(distance)}
                <RotationFigureOf>nm</RotationFigureOf>
              </RotationFigure>
            )}
          </dl>
        </div>

        <RotationTimelineChart
          legs={legs}
          now={now}
          size="hero"
          sweep={true}
          highlightedLegId={highlightedLegId}
          onHighlight={setHighlightedLegId}
          legHref={pathOf}
          transitionName={rotationTransitionName(rotation.id)}
        />
      </Container>

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <PilotRotationLegs
            legs={legs}
            currentFlightId={inProgress?.id ?? null}
            highlightedLegId={highlightedLegId}
            onHighlight={setHighlightedLegId}
            className="flex-1"
          />
          {rotation.isCanceled && <PilotRotationCancellation rotation={rotation} />}
        </div>
        <PilotRotationRoute
          tracks={tracks}
          airports={stops}
          highlightedLegId={highlightedLegId}
          onHighlight={setHighlightedLegId}
          onOpen={openLeg}
        />
      </div>
    </div>
  );
}
