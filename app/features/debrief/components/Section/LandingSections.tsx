import React from "react";
import { twMerge } from "tailwind-merge";
import { PlotStack } from "~/features/debrief/components/Chart/PlotStack";
import { PlotZoomControls } from "~/features/debrief/components/Chart/PlotZoomControls";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { DebriefFigure } from "~/features/debrief/components/Section/DebriefFigure";
import { FlareTable } from "~/features/debrief/components/Section/FlareTable";
import { HeadlineCard } from "~/features/debrief/components/Section/HeadlineCard";
import { RunwayCard } from "~/features/debrief/components/Section/RunwayCard";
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
  formatKnots,
  formatMoment,
  sideOf,
} from "~/features/debrief/model/mapper/debriefFigures.mapper";
import type { PlotDomain } from "~/features/debrief/model/plot.model";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

const CHART_TILE = "p-3";
const LEAST_APPROACH_NM = 0.5;
const LEAST_FLARE_S = 3;
const LEAST_RUNWAY_M = 300;

type Props = {
  landing: LandingDebrief;
  airport: string;
  at: number;
  onPick: (at: number) => void;
};

type LandingRunwayFiguresProps = {
  landing: LandingDebrief;
};

function LandingRunwayFigures({ landing }: LandingRunwayFiguresProps) {
  const { frame, key, exit, thresholdHeight } = landing;

  return (
    <>
      <DebriefFigure
        label="Touchdown point"
        value={figure(key.along)}
        unit="m"
        note={frame.isMeasured ? `${figure((key.along / frame.pavementEnd) * 100)}% of the runway` : undefined}
      />
      <DebriefFigure
        label="Off the centreline"
        value={figure(Math.abs(key.right), 1)}
        unit="m"
        note={sideOf(key.right)}
      />
      <DebriefFigure
        label="Over the threshold"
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

export function LandingSections({ landing, airport, at, onPick }: Props) {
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
    <>
      {frame.runway !== null && onRunway.length > 1 && (
        <RunwayCard
          runway={frame.runway}
          airport={airport}
          figures={<LandingRunwayFigures landing={landing} />}
          aside={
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
            at={at}
          />
        </RunwayCard>
      )}

      <HeadlineCard
        title="Touchdown"
        value={figure(landing.sinkRate)}
        unit="fpm"
        caption={
          landing.isSinkFromSimulator
            ? "Sink rate at touchdown, the simulator's own value"
            : "Sink rate at touchdown, worked out from the altitude"
        }
        notes={landingNotes(landing)}
      >
        <DebriefFigure
          isTile
          label="Indicated speed"
          value={figure(key.moment.indicatedAirspeed)}
          unit="kt"
          note={`${formatKnots(key.moment.groundSpeed)} over the ground`}
        />
        <DebriefFigure isTile label="Pitch" value={formatAngle(landing.pitch)} note={describeBank(landing.bank)} />
        <DebriefFigure
          isTile
          label="Peak G"
          value={figure(peakG?.moment.gForce ?? null, 2)}
          note={peakG === null ? undefined : `${formatMoment(peakG.at - key.at)} from touchdown`}
        />
      </HeadlineCard>

      <TintedCard
        title="Approach profile"
        aside={
          <PlotZoomControls
            label="Approach profile zoom"
            wholeLabel="Show the whole approach"
            zoom={approachZoom}
            focus={shareOf(distance, distanceToThreshold(nearestPoint(approach, at)))}
          />
        }
      >
        <div className={twMerge(TINTED_TILE, CHART_TILE)}>
          <PlotStack
            label="Approach against the distance to the runway"
            points={approach}
            x={distanceToThreshold}
            domain={distance}
            ticks={nauticalTicks}
            axis={frame.runway === null ? "NM to touchdown" : "NM to the threshold"}
            rows={(visible) => approachRows(landing, visible)}
            zoom={approachZoom}
            configuration={landing.configuration}
            at={at}
            onPick={onPick}
          />
        </div>
      </TintedCard>

      <TintedCard
        title="Flare"
        className="@container"
        aside={
          <PlotZoomControls
            label="Flare zoom"
            wholeLabel="Show the whole flare"
            zoom={flareZoom}
            focus={shareOf(seconds, secondsFrom(key.at)(nearestPoint(closeUp, at)))}
          />
        }
      >
        <div className="grid gap-3 @4xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div className={twMerge(TINTED_TILE, CHART_TILE)}>
            <PlotStack
              label="Sink rate, pitch and G around touchdown"
              points={closeUp}
              x={secondsFrom(key.at)}
              domain={seconds}
              ticks={secondsTicks}
              axis="Seconds from touchdown"
              rows={(visible) => flareRows(landing, visible)}
              zoom={flareZoom}
              marks={[{ at: 0, label: "Touchdown" }]}
              at={at}
              onPick={onPick}
            />
          </div>
          <div className={twMerge(TINTED_TILE, CHART_TILE)}>
            <FlareTable rows={landing.flare} at={at} onPick={onPick} />
          </div>
        </div>
      </TintedCard>
    </>
  );
}
