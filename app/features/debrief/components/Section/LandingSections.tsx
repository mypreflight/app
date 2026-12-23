import React from "react";
import { twMerge } from "tailwind-merge";
import { PlotStack } from "~/features/debrief/components/Chart/PlotStack";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { DebriefFigure } from "~/features/debrief/components/Section/DebriefFigure";
import { FlareTable } from "~/features/debrief/components/Section/FlareTable";
import { RunwayCard } from "~/features/debrief/components/Section/RunwayCard";
import {
  approachPoints,
  approachReach,
  approachRows,
  distanceToThreshold,
  flareRows,
  secondsDomain,
  secondsFrom,
  secondsTicks,
} from "~/features/debrief/model/calculation/debriefPlots.calculation";
import { ticksWithin } from "~/features/debrief/model/calculation/plot.calculation";
import type { LandingDebrief } from "~/features/debrief/model/debrief.model";
import { figure, formatMoment, sideOf } from "~/features/debrief/model/mapper/debriefFigures.mapper";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

const CHART_TILE = "p-3";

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

export function LandingSections({ landing, airport, at, onPick }: Props) {
  const { frame, key, trace, closeUp, exit, speedMarks } = landing;
  const reach = approachReach(landing);
  const onRunway = trace.filter(
    (point) => point.along >= frame.pavementStart && (exit === null || point.at <= exit.at),
  );
  const seconds = secondsDomain(closeUp, key.at);

  return (
    <>
      <TintedCard title="Approach">
        <div className={twMerge(TINTED_TILE, CHART_TILE)}>
          <PlotStack
            label="Approach against the distance to the runway"
            points={approachPoints(landing)}
            x={distanceToThreshold}
            domain={[reach, Math.min(0, distanceToThreshold(key))]}
            ticks={ticksWithin([0, reach], 6)}
            axis={frame.runway === null ? "NM to touchdown" : "NM to the threshold"}
            rows={approachRows(landing)}
            configuration={landing.configuration}
            at={at}
            onPick={onPick}
          />
        </div>
      </TintedCard>

      <TintedCard title="Flare" className="@container">
        <div className="grid gap-3 @4xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div className={twMerge(TINTED_TILE, CHART_TILE)}>
            <PlotStack
              label="Sink rate, pitch and G around touchdown"
              points={closeUp}
              x={secondsFrom(key.at)}
              domain={seconds}
              ticks={secondsTicks(seconds)}
              axis="Seconds from touchdown"
              rows={flareRows(landing)}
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

      {frame.runway !== null && onRunway.length > 1 && (
        <RunwayCard runway={frame.runway} airport={airport} figures={<LandingRunwayFigures landing={landing} />}>
          <RunwayTrack
            frame={frame}
            points={onRunway}
            keyPoint={key}
            keyLabel="Touchdown"
            speedMarks={speedMarks}
            exit={exit}
            showsTouchdownZone
            at={at}
          />
        </RunwayCard>
      )}
    </>
  );
}
