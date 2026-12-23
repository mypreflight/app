import React from "react";
import { PlotStack } from "~/features/debrief/components/Chart/PlotStack";
import { PlotZoomControls } from "~/features/debrief/components/Chart/PlotZoomControls";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { PartInstruments } from "~/features/debrief/components/Instrument/PartInstruments";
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
import { runwayReach } from "~/features/debrief/model/calculation/runwayFrame.calculation";
import { shareOf } from "~/features/debrief/model/calculation/zoom.calculation";
import type { RunwaySpan, TakeoffDebrief } from "~/features/debrief/model/debrief.model";
import { figure } from "~/features/debrief/model/mapper/debriefFigures.mapper";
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

function rollSpans({ frame, key, rollStart, rollLength }: TakeoffDebrief): RunwaySpan[] {
  const roll = `${figure(rollLength)} m roll`;
  const label =
    frame.runway === null ? roll : `${roll}, ${figure((rollLength / frame.runway.length) * 100)}% of the runway`;

  return [{ key: "roll", label, summary: label, from: rollStart.along, to: key.along }];
}

export function TakeoffSections({ takeoff, airport, at, onPick, isFitted = false }: Props) {
  const { frame, ground, key, trace, closeUp, climb, widestOnRoll, peakG } = takeoff;
  const seconds = secondsDomain(closeUp, key.at);
  const distance: PlotDomain = [0, distanceFlown(trace[trace.length - 1])];
  const reach = runwayReach(frame);
  const beyond = trace.findIndex(({ along }) => along > reach[1]);
  const overRunway = beyond === -1 ? trace : trace.slice(0, beyond + 1);
  const runwayZoom = usePlotZoom(reach, LEAST_RUNWAY_M);
  const rotationZoom = usePlotZoom(seconds, LEAST_ROTATION_S);
  const climbZoom = usePlotZoom(distance, LEAST_CLIMB_NM);

  return (
    <PartCard title="Takeoff" designator={frame.runway?.designator ?? null} airport={airport}>
      <div className={FIRST_COLUMN}>
        {frame.runway !== null && overRunway.length > 1 && (
          <RunwayTile
            controls={
              <PlotZoomControls
                label="Runway zoom"
                wholeLabel="Show the whole runway"
                zoom={runwayZoom}
                focus={shareOf(reach, nearestPoint(overRunway, at).along)}
              />
            }
            note={`Within ${figure(Math.abs(widestOnRoll.right), 1)} m of centre`}
            spans={rollSpans(takeoff)}
            isFitted={isFitted}
          >
            {(shownSpans) => (
              <RunwayTrack
                frame={frame}
                ground={ground}
                points={overRunway}
                keyPoint={key}
                keyLabel="Lift-off"
                showsTouchdownZone={false}
                reach={reach}
                zoom={runwayZoom}
                spans={shownSpans}
                isFitted={isFitted}
                at={at}
              />
            )}
          </RunwayTile>
        )}

        <HeadlineTile
          title="Speed at lift-off"
          value={figure(key.moment.indicatedAirspeed)}
          unit="kt"
          note={climb === null ? undefined : `Climbed at ${figure(climb.rate)} fpm, ${figure(climb.gradient)} ft/NM`}
        >
          <PartInstruments
            keyPoint={key}
            pitch={key.moment.pitch}
            bank={key.moment.bank}
            peakG={peakG}
            frame={frame}
            offset={key.right}
            offsetLabel="Offset"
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
        scale="NM flown"
        controls={
          <PlotZoomControls
            label="Climb profile zoom"
            wholeLabel="Show the whole climb"
            zoom={climbZoom}
            focus={shareOf(distance, distanceFlown(nearestPoint(trace, at)))}
          />
        }
      >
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
