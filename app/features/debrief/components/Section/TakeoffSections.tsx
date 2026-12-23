import React from "react";
import { PlotStack } from "~/features/debrief/components/Chart/PlotStack";
import { PlotZoomControls } from "~/features/debrief/components/Chart/PlotZoomControls";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { DebriefFact } from "~/features/debrief/components/Section/DebriefFact";
import { DebriefFigure } from "~/features/debrief/components/Section/DebriefFigure";
import { DebriefTile } from "~/features/debrief/components/Section/DebriefTile";
import { FIRST_COLUMN } from "~/features/debrief/components/Section/debriefLayout";
import { HeadlineTile } from "~/features/debrief/components/Section/HeadlineTile";
import { PartCard } from "~/features/debrief/components/Section/PartCard";
import { RunwayTile } from "~/features/debrief/components/Section/RunwayTile";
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
  formatMoment,
  sideOf,
} from "~/features/debrief/model/mapper/debriefFigures.mapper";
import type { PlotDomain } from "~/features/debrief/model/plot.model";

const LEAST_RUNWAY_M = 300;
const LEAST_ROTATION_S = 3;
const LEAST_CLIMB_NM = 0.5;

type Props = {
  takeoff: TakeoffDebrief;
  airport: string;
  at: number;
  onPick: (at: number) => void;
  isFitted?: boolean;
};

export function TakeoffSections({ takeoff, airport, at, onPick, isFitted = false }: Props) {
  const { frame, key, trace, closeUp, climb, widestOnRoll, peakG, rollLength } = takeoff;
  const seconds = secondsDomain(closeUp, key.at);
  const distance: PlotDomain = [0, distanceFlown(trace[trace.length - 1])];
  const pavement: PlotDomain = [frame.pavementStart, frame.pavementEnd];
  const overRunway = trace.filter(({ along }) => along <= frame.pavementEnd);
  const runwayZoom = usePlotZoom(pavement, LEAST_RUNWAY_M);
  const rotationZoom = usePlotZoom(seconds, LEAST_ROTATION_S);
  const climbZoom = usePlotZoom(distance, LEAST_CLIMB_NM);

  return (
    <PartCard title="Takeoff" designator={frame.runway?.designator ?? null} airport={airport}>
      <div className={frame.runway === null ? "min-w-0" : FIRST_COLUMN}>
        {frame.runway !== null && overRunway.length > 1 && (
          <RunwayTile
            controls={
              <PlotZoomControls
                label="Runway zoom"
                wholeLabel="Show the whole runway"
                zoom={runwayZoom}
                focus={shareOf(pavement, nearestPoint(overRunway, at).along)}
              />
            }
            figures={
              <>
                <DebriefFigure label="Lift-off" value={figure(key.along)} unit="m" note="Past the threshold" />
                <DebriefFigure
                  label="Widest off centre"
                  value={figure(Math.abs(widestOnRoll.right), 1)}
                  unit="m"
                  note={`${sideOf(widestOnRoll.right)}, on the roll`}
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
              isFitted={isFitted}
              at={at}
            />
          </RunwayTile>
        )}

        <HeadlineTile title="Speed at lift-off" value={figure(key.moment.indicatedAirspeed)} unit="kt">
          <DebriefFact label="Ground speed" value={figure(key.moment.groundSpeed)} unit="kt" />
          <DebriefFact
            label="Takeoff roll"
            value={figure(rollLength)}
            unit="m"
            note={frame.runway === null ? undefined : `${figure((rollLength / frame.runway.length) * 100)}% of runway`}
          />
          <DebriefFact label="Pitch" value={formatAngle(key.moment.pitch)} note={describeBank(key.moment.bank)} />
          <DebriefFact
            label="Peak G"
            value={figure(peakG?.moment.gForce ?? null, 2)}
            note={peakG === null ? undefined : formatMoment(peakG.at - key.at)}
          />
        </HeadlineTile>
      </div>

      <DebriefTile
        title="Rotation"
        scale="Seconds from lift-off"
        controls={
          <PlotZoomControls
            label="Rotation zoom"
            wholeLabel="Show the whole rotation"
            zoom={rotationZoom}
            focus={shareOf(seconds, secondsFrom(key.at)(nearestPoint(closeUp, at)))}
          />
        }
      >
        <div className="min-h-0 flex-1">
          <PlotStack
            label="Height, pitch and G around lift-off"
            points={closeUp}
            x={secondsFrom(key.at)}
            domain={seconds}
            ticks={secondsTicks}
            rows={(visible) => rotationRows(takeoff, visible)}
            zoom={rotationZoom}
            isFitted={isFitted}
            marks={[{ at: 0, label: "Lift-off" }]}
            at={at}
            onPick={onPick}
          />
        </div>
      </DebriefTile>

      <DebriefTile
        title="Climb profile"
        scale="NM flown from the start of the roll"
        controls={
          <PlotZoomControls
            label="Climb profile zoom"
            wholeLabel="Show the whole climb"
            zoom={climbZoom}
            focus={shareOf(distance, distanceFlown(nearestPoint(trace, at)))}
          />
        }
      >
        {climb !== null && (
          <dl className="grid shrink-0 grid-cols-2 gap-x-6 border-b border-gray-200 dark:border-gray-800">
            <DebriefFact label="Climb rate" value={figure(climb.rate)} unit="fpm" />
            <DebriefFact label="Gradient" value={figure(climb.gradient)} unit="ft/NM" />
          </dl>
        )}
        <div className="min-h-0 flex-1">
          <PlotStack
            label="Climb against the distance flown"
            points={trace}
            x={distanceFlown}
            domain={distance}
            ticks={nauticalTicks}
            rows={(visible) => climbRows(takeoff, visible)}
            zoom={climbZoom}
            isFitted={isFitted}
            marks={[{ at: distanceFlown(key), label: "Lift-off" }]}
            configuration={takeoff.configuration}
            at={at}
            onPick={onPick}
          />
        </div>
      </DebriefTile>
    </PartCard>
  );
}
