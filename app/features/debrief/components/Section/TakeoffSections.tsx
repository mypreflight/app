import React from "react";
import { twMerge } from "tailwind-merge";
import { PlotStack } from "~/features/debrief/components/Chart/PlotStack";
import { PlotZoomControls } from "~/features/debrief/components/Chart/PlotZoomControls";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { DebriefFigure } from "~/features/debrief/components/Section/DebriefFigure";
import { HeadlineCard } from "~/features/debrief/components/Section/HeadlineCard";
import { RunwayCard } from "~/features/debrief/components/Section/RunwayCard";
import { usePlotZoom } from "~/features/debrief/hooks/usePlotZoom";
import {
  climbRows,
  distanceFlown,
  nauticalTicks,
  rotationRows,
  secondsDomain,
  secondsFrom,
  secondsTicks,
} from "~/features/debrief/model/calculation/debriefPlots.calculation";
import { nearestPoint } from "~/features/debrief/model/calculation/moment.calculation";
import { shareOf } from "~/features/debrief/model/calculation/zoom.calculation";
import type { TakeoffDebrief } from "~/features/debrief/model/debrief.model";
import {
  describeBank,
  figure,
  formatAngle,
  formatKnots,
  formatMoment,
  sideOf,
} from "~/features/debrief/model/mapper/debriefFigures.mapper";
import type { PlotDomain } from "~/features/debrief/model/plot.model";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

const CHART_TILE = "p-3";
const LEAST_RUNWAY_M = 300;
const LEAST_ROTATION_S = 3;
const LEAST_CLIMB_NM = 0.5;

type Props = {
  takeoff: TakeoffDebrief;
  airport: string;
  at: number;
  onPick: (at: number) => void;
};

export function TakeoffSections({ takeoff, airport, at, onPick }: Props) {
  const { frame, key, trace, closeUp, climb, widestOnRoll, peakG, rollLength } = takeoff;
  const seconds = secondsDomain(closeUp, key.at);
  const distance: PlotDomain = [0, distanceFlown(trace[trace.length - 1])];
  const pavement: PlotDomain = [frame.pavementStart, frame.pavementEnd];
  const overRunway = trace.filter(({ along }) => along <= frame.pavementEnd);
  const runwayZoom = usePlotZoom(pavement, LEAST_RUNWAY_M);
  const rotationZoom = usePlotZoom(seconds, LEAST_ROTATION_S);
  const climbZoom = usePlotZoom(distance, LEAST_CLIMB_NM);

  return (
    <>
      {frame.runway !== null && overRunway.length > 1 && (
        <RunwayCard
          runway={frame.runway}
          airport={airport}
          aside={
            <PlotZoomControls
              label="Runway zoom"
              wholeLabel="Show the whole runway"
              zoom={runwayZoom}
              focus={shareOf(pavement, nearestPoint(overRunway, at).along)}
            />
          }
          figures={
            <>
              <DebriefFigure
                label="Lift-off point"
                value={figure(key.along)}
                unit="m"
                note="Past the threshold"
                className="col-span-2"
              />
              <DebriefFigure
                label="Farthest off the centreline"
                value={figure(Math.abs(widestOnRoll.right), 1)}
                unit="m"
                note={`${sideOf(widestOnRoll.right)}, on the roll`}
                className="col-span-2"
              />
            </>
          }
        >
          <RunwayTrack
            frame={frame}
            points={overRunway}
            keyPoint={key}
            keyLabel="Lift-off"
            showsTouchdownZone={false}
            zoom={runwayZoom}
            at={at}
          />
        </RunwayCard>
      )}

      <HeadlineCard
        title="Lift-off"
        value={figure(key.moment.indicatedAirspeed)}
        unit="kt"
        caption={`Indicated speed at lift-off, ${formatKnots(key.moment.groundSpeed)} over the ground`}
      >
        <DebriefFigure
          isTile
          label="Takeoff roll"
          value={figure(rollLength)}
          unit="m"
          note={
            frame.runway === null
              ? undefined
              : `${figure((rollLength / frame.runway.length) * 100)}% of the runway's length`
          }
        />
        <DebriefFigure
          isTile
          label="Pitch"
          value={formatAngle(key.moment.pitch)}
          note={describeBank(key.moment.bank)}
        />
        <DebriefFigure
          isTile
          label="Peak G"
          value={figure(peakG?.moment.gForce ?? null, 2)}
          note={peakG === null ? undefined : `${formatMoment(peakG.at - key.at)} from lift-off`}
        />
      </HeadlineCard>

      <TintedCard
        title="Rotation"
        aside={
          <PlotZoomControls
            label="Rotation zoom"
            wholeLabel="Show the whole rotation"
            zoom={rotationZoom}
            focus={shareOf(seconds, secondsFrom(key.at)(nearestPoint(closeUp, at)))}
          />
        }
      >
        <div className={twMerge(TINTED_TILE, CHART_TILE)}>
          <PlotStack
            label="Height, pitch and G around lift-off"
            points={closeUp}
            x={secondsFrom(key.at)}
            domain={seconds}
            ticks={secondsTicks}
            axis="Seconds from lift-off"
            rows={(visible) => rotationRows(takeoff, visible)}
            zoom={rotationZoom}
            marks={[{ at: 0, label: "Lift-off" }]}
            at={at}
            onPick={onPick}
          />
        </div>
      </TintedCard>

      <TintedCard
        title="Climb profile"
        aside={
          <PlotZoomControls
            label="Climb profile zoom"
            wholeLabel="Show the whole climb"
            zoom={climbZoom}
            focus={shareOf(distance, distanceFlown(nearestPoint(trace, at)))}
          />
        }
      >
        {climb !== null && (
          <dl className="grid grid-cols-2 gap-3">
            <DebriefFigure
              isTile
              label="Climb rate"
              value={figure(climb.rate)}
              unit="fpm"
              note={`From ${climb.fromHeight} to ${figure(climb.toHeight)} ft`}
            />
            <DebriefFigure
              isTile
              label="Climb gradient"
              value={figure(climb.gradient)}
              unit="ft/NM"
              note={`From ${climb.fromHeight} to ${figure(climb.toHeight)} ft`}
            />
          </dl>
        )}
        <div className={twMerge(TINTED_TILE, CHART_TILE)}>
          <PlotStack
            label="Climb against the distance flown"
            points={trace}
            x={distanceFlown}
            domain={distance}
            ticks={nauticalTicks}
            axis="NM flown from the start of the roll"
            rows={(visible) => climbRows(takeoff, visible)}
            zoom={climbZoom}
            marks={[{ at: distanceFlown(key), label: "Lift-off" }]}
            configuration={takeoff.configuration}
            at={at}
            onPick={onPick}
          />
        </div>
      </TintedCard>
    </>
  );
}
