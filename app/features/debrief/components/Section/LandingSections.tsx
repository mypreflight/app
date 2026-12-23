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
  approachDomain,
  approachPoints,
  approachRows,
  distanceToThreshold,
  flareRows,
  nauticalTicks,
  secondsDomain,
  secondsFrom,
  secondsTicks,
} from "~/features/debrief/model/calculation/debriefPlots.calculation";
import { nearestPoint } from "~/features/debrief/model/calculation/moment.calculation";
import { runwayReach } from "~/features/debrief/model/calculation/runwayFrame.calculation";
import { shareOf } from "~/features/debrief/model/calculation/zoom.calculation";
import type { LandingDebrief, RunwaySpan } from "~/features/debrief/model/debrief.model";
import { figure, formatFeet } from "~/features/debrief/model/mapper/debriefFigures.mapper";

const LEAST_APPROACH_NM = 0.5;
const LEAST_FLARE_S = 3;
const LEAST_RUNWAY_M = 300;
const BEFORE_THRESHOLD_SHARE = 0.15;

type Props = {
  landing: LandingDebrief;
  airport: string;
  at: number;
  onPick: (at: number) => void;
  isFitted?: boolean;
};

function landingSpans({ key, exit }: LandingDebrief): RunwaySpan[] {
  return [
    {
      key: "touchdown",
      label: `${figure(key.along)} m`,
      summary: `${figure(key.along)} m past the threshold`,
      from: 0,
      to: key.along,
    },
    ...(exit === null
      ? []
      : [
          {
            key: "rollout",
            label: `${figure(exit.along - key.along)} m rollout`,
            summary: `${figure(exit.along - key.along)} m rollout`,
            from: key.along,
            to: exit.along,
          },
        ]),
  ];
}

function thresholdNote({ thresholdHeight }: LandingDebrief): string | undefined {
  return thresholdHeight === null ? undefined : `${formatFeet(thresholdHeight)} over the threshold`;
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
  const { frame, ground, key, trace, closeUp, exit, speedMarks, peakG, exitTaxiway } = landing;
  const approach = approachPoints(landing);
  const distance = approachDomain(landing);
  const reach = runwayReach(frame, BEFORE_THRESHOLD_SHARE);
  const arriving = trace.findIndex(({ along }) => along >= reach[0]);
  const onRunway =
    arriving === -1
      ? []
      : trace.slice(Math.max(0, arriving - 1)).filter(({ at: time }) => exit === null || time <= exit.at);
  const seconds = secondsDomain(closeUp, key.at);
  const approachZoom = usePlotZoom(distance, LEAST_APPROACH_NM);
  const flareZoom = usePlotZoom(seconds, LEAST_FLARE_S);
  const runwayZoom = usePlotZoom(reach, LEAST_RUNWAY_M);

  return (
    <PartCard
      title="Landing"
      designator={frame.runway?.designator ?? null}
      airport={airport}
      notes={landingNotes(landing)}
    >
      <div className={FIRST_COLUMN}>
        {frame.runway !== null && onRunway.length > 1 && (
          <RunwayTile
            note={exitTaxiway === null ? undefined : `Vacated at ${exitTaxiway.name}`}
            controls={
              <PlotZoomControls
                label="Runway zoom"
                wholeLabel="Show the whole runway"
                zoom={runwayZoom}
                focus={shareOf(reach, nearestPoint(onRunway, at).along)}
              />
            }
            spans={landingSpans(landing)}
            isFitted={isFitted}
          >
            {(shownSpans) => (
              <RunwayTrack
                frame={frame}
                ground={ground}
                exitTaxiway={exitTaxiway}
                points={onRunway}
                keyPoint={key}
                keyLabel="Touchdown"
                speedMarks={speedMarks}
                exit={exit}
                showsTouchdownZone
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
          title="Sink rate at touchdown"
          value={figure(landing.sinkRate)}
          unit="fpm"
          note={landing.isSinkFromSimulator ? thresholdNote(landing) : "Worked out from the altitude"}
        >
          <PartInstruments
            keyPoint={key}
            pitch={landing.pitch}
            bank={landing.bank}
            peakG={peakG}
            frame={frame}
            offset={key.right}
            offsetLabel="Offset"
          />
        </HeadlineTile>
      </div>

      <DebriefTile
        title="Approach profile"
        scale={frame.runway === null ? "NM to touchdown" : "NM to runway"}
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
            marks={frame.runway === null ? [] : [{ at: 0, label: "Threshold" }]}
            pavementFrom={frame.runway === null ? null : 0}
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
        <div className="min-h-0 flex-1">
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
      </DebriefTile>
    </PartCard>
  );
}
