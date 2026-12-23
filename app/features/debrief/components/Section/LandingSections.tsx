import React from "react";
import { PlotStack } from "~/features/debrief/components/Chart/PlotStack";
import { PlotZoomControls } from "~/features/debrief/components/Chart/PlotZoomControls";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { DebriefFact } from "~/features/debrief/components/Section/DebriefFact";
import { DebriefFigure } from "~/features/debrief/components/Section/DebriefFigure";
import { DebriefTile } from "~/features/debrief/components/Section/DebriefTile";
import { FIRST_COLUMN } from "~/features/debrief/components/Section/debriefLayout";
import { FlareTable } from "~/features/debrief/components/Section/FlareTable";
import { HeadlineTile } from "~/features/debrief/components/Section/HeadlineTile";
import { PartCard } from "~/features/debrief/components/Section/PartCard";
import { RunwayTile } from "~/features/debrief/components/Section/RunwayTile";
import { usePlotZoom } from "~/features/debrief/hooks/usePlotZoom";
import {
  approachPoints,
  approachReach,
  approachRows,
  distanceToThreshold,
  flareRows,
  nauticalTicks,
  secondsDomain,
  secondsFrom,
  secondsTicks,
} from "~/features/debrief/model/calculation/debriefPlots.calculation";
import { nearestPoint } from "~/features/debrief/model/calculation/moment.calculation";
import { shareOf } from "~/features/debrief/model/calculation/zoom.calculation";
import type { LandingDebrief } from "~/features/debrief/model/debrief.model";
import {
  describeBank,
  figure,
  formatAngle,
  formatMoment,
  sideOf,
} from "~/features/debrief/model/mapper/debriefFigures.mapper";
import type { PlotDomain } from "~/features/debrief/model/plot.model";

const LEAST_APPROACH_NM = 0.5;
const LEAST_FLARE_S = 3;
const LEAST_RUNWAY_M = 300;

type Props = {
  landing: LandingDebrief;
  airport: string;
  at: number;
  onPick: (at: number) => void;
  isFitted?: boolean;
};

type LandingRunwayFiguresProps = {
  landing: LandingDebrief;
};

function LandingRunwayFigures({ landing }: LandingRunwayFiguresProps) {
  const { frame, key, exit, thresholdHeight } = landing;

  return (
    <>
      <DebriefFigure
        label="Touchdown"
        value={figure(key.along)}
        unit="m"
        note={frame.isMeasured ? `${figure((key.along / frame.pavementEnd) * 100)}% of the runway` : undefined}
      />
      <DebriefFigure label="Off centre" value={figure(Math.abs(key.right), 1)} unit="m" note={sideOf(key.right)} />
      <DebriefFigure
        label="At threshold"
        value={figure(thresholdHeight)}
        unit={thresholdHeight === null ? undefined : "ft"}
        note={thresholdHeight === null ? "Not recorded" : undefined}
      />
      <DebriefFigure
        label="Rollout"
        value={exit === null ? "—" : figure(exit.along - key.along)}
        unit={exit === null ? undefined : "m"}
        note={exit === null ? "No exit recorded" : `Clear ${formatMoment(exit.at - key.at)}`}
      />
    </>
  );
}

function landingNotes({ bounces, earlierLandings }: LandingDebrief): string[] {
  return [
    ...(earlierLandings > 0
      ? [`This flight landed ${earlierLandings + 1} times. The debrief shows the last landing.`]
      : []),
    ...(bounces > 0
      ? [
          `The wheels left the runway again ${bounces === 1 ? "once" : `${bounces} times`} after touchdown. The figures are for the first touch.`,
        ]
      : []),
  ];
}

export function LandingSections({ landing, airport, at, onPick, isFitted = false }: Props) {
  const { frame, key, trace, closeUp, exit, speedMarks, peakG } = landing;
  const approach = approachPoints(landing);
  const distance: PlotDomain = [approachReach(landing), Math.min(0, distanceToThreshold(key))];
  const pavement: PlotDomain = [frame.pavementStart, frame.pavementEnd];
  const onRunway = trace.filter(
    (point) => point.along >= frame.pavementStart && (exit === null || point.at <= exit.at),
  );
  const seconds = secondsDomain(closeUp, key.at);
  const approachZoom = usePlotZoom(distance, LEAST_APPROACH_NM);
  const flareZoom = usePlotZoom(seconds, LEAST_FLARE_S);
  const runwayZoom = usePlotZoom(pavement, LEAST_RUNWAY_M);

  return (
    <PartCard
      title="Landing"
      designator={frame.runway?.designator ?? null}
      airport={airport}
      notes={landingNotes(landing)}
    >
      <div className={frame.runway === null ? "min-w-0" : FIRST_COLUMN}>
        {frame.runway !== null && onRunway.length > 1 && (
          <RunwayTile
            figures={<LandingRunwayFigures landing={landing} />}
            controls={
              <PlotZoomControls
                label="Runway zoom"
                wholeLabel="Show the whole runway"
                zoom={runwayZoom}
                focus={shareOf(pavement, nearestPoint(onRunway, at).along)}
              />
            }
          >
            <RunwayTrack
              frame={frame}
              points={onRunway}
              keyPoint={key}
              keyLabel="Touchdown"
              speedMarks={speedMarks}
              exit={exit}
              showsTouchdownZone
              zoom={runwayZoom}
              isFitted={isFitted}
              at={at}
            />
          </RunwayTile>
        )}

        <HeadlineTile
          title="Sink rate at touchdown"
          value={figure(landing.sinkRate)}
          unit="fpm"
          note={landing.isSinkFromSimulator ? undefined : "Worked out from the altitude"}
        >
          <DebriefFact label="Indicated speed" value={figure(key.moment.indicatedAirspeed)} unit="kt" />
          <DebriefFact label="Ground speed" value={figure(key.moment.groundSpeed)} unit="kt" />
          <DebriefFact label="Pitch" value={formatAngle(landing.pitch)} note={describeBank(landing.bank)} />
          <DebriefFact
            label="Peak G"
            value={figure(peakG?.moment.gForce ?? null, 2)}
            note={peakG === null ? undefined : formatMoment(peakG.at - key.at)}
          />
        </HeadlineTile>
      </div>

      <DebriefTile
        title="Approach profile"
        scale={frame.runway === null ? "NM to touchdown" : "NM to the threshold"}
        controls={
          <PlotZoomControls
            label="Approach profile zoom"
            wholeLabel="Show the whole approach"
            zoom={approachZoom}
            focus={shareOf(distance, distanceToThreshold(nearestPoint(approach, at)))}
          />
        }
      >
        <div className="min-h-0 flex-1">
          <PlotStack
            label="Approach against the distance to the runway"
            points={approach}
            x={distanceToThreshold}
            domain={distance}
            ticks={nauticalTicks}
            rows={(visible) => approachRows(landing, visible)}
            zoom={approachZoom}
            isFitted={isFitted}
            configuration={landing.configuration}
            at={at}
            onPick={onPick}
          />
        </div>
      </DebriefTile>

      <DebriefTile
        title="Flare"
        scale="Seconds from touchdown"
        controls={
          <PlotZoomControls
            label="Flare zoom"
            wholeLabel="Show the whole flare"
            zoom={flareZoom}
            focus={shareOf(seconds, secondsFrom(key.at)(nearestPoint(closeUp, at)))}
          />
        }
      >
        <div className="grid min-h-0 flex-1 gap-3 @min-[40rem]:grid-cols-[minmax(0,1fr)_9.5rem]">
          <div className="min-h-0 min-w-0">
            <PlotStack
              label="Sink rate, pitch and G around touchdown"
              points={closeUp}
              x={secondsFrom(key.at)}
              domain={seconds}
              ticks={secondsTicks}
              rows={(visible) => flareRows(landing, visible)}
              zoom={flareZoom}
              isFitted={isFitted}
              marks={[{ at: 0, label: "Touchdown" }]}
              at={at}
              onPick={onPick}
            />
          </div>
          <div className="border-gray-200 @min-[40rem]:border-s @min-[40rem]:ps-3 dark:border-gray-800">
            <FlareTable rows={landing.flare} at={at} onPick={onPick} />
          </div>
        </div>
      </DebriefTile>
    </PartCard>
  );
}
