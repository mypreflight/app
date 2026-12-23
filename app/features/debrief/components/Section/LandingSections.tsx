import React from "react";
import { PlotStack } from "~/features/debrief/components/Chart/PlotStack";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { DebriefCard } from "~/features/debrief/components/Section/DebriefCard";
import { FlareTable } from "~/features/debrief/components/Section/FlareTable";
import type { Replay } from "~/features/debrief/hooks/useReplay";
import {
  approachPoints,
  approachReach,
  approachRows,
  distanceToThreshold,
  flareRows,
  secondsDomain,
  secondsFrom,
} from "~/features/debrief/model/calculation/debriefPlots.calculation";
import { ticksWithin } from "~/features/debrief/model/calculation/plot.calculation";
import type { LandingDebrief } from "~/features/debrief/model/debrief.model";
import {
  describeBank,
  figure,
  formatAngle,
  formatKnots,
  formatMoment,
  sideOf,
} from "~/features/debrief/model/mapper/debriefFigures.mapper";
import { StatBlock } from "~/shared/ui/Display/StatBlock";

type Props = {
  landing: LandingDebrief;
  replay: Replay;
};

function runwayShare({ frame, key }: LandingDebrief): string {
  return frame.isMeasured
    ? `Past the threshold, ${figure((key.along / frame.pavementEnd) * 100)}% of the runway`
    : "Past the threshold";
}

export function LandingSections({ landing, replay }: Props) {
  const { frame, key, trace, closeUp, peakG, exit, thresholdHeight, speedMarks, sinkRate } = landing;
  const reach = approachReach(landing);
  const hasRunway = frame.runway !== null;
  const onRunway = trace.filter(({ at, along }) => along >= frame.pavementStart && (exit === null || at <= exit.at));
  const seconds = secondsDomain(closeUp, key.at);

  return (
    <>
      <DebriefCard title="Touchdown">
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 @xl:grid-cols-4">
          <StatBlock
            label="Sink rate"
            value={figure(sinkRate)}
            unit="fpm"
            meta={landing.isSinkFromSimulator ? "The simulator's own value" : "Worked out from the altitude"}
          />
          <StatBlock
            label="Peak G"
            value={figure(peakG?.moment.gForce ?? null, 2)}
            meta={peakG === null ? undefined : `${formatMoment(peakG.at - key.at)} from touchdown`}
          />
          <StatBlock label="Pitch" value={formatAngle(landing.pitch)} meta={describeBank(landing.bank)} />
          <StatBlock
            label="Indicated speed"
            value={figure(key.moment.indicatedAirspeed)}
            unit="kt"
            meta={`${formatKnots(key.moment.groundSpeed)} over the ground`}
          />
          {hasRunway && (
            <>
              <StatBlock label="Touchdown point" value={figure(key.along)} unit="m" meta={runwayShare(landing)} />
              <StatBlock
                label="Off the centreline"
                value={figure(Math.abs(key.right), 1)}
                unit="m"
                meta={sideOf(key.right)}
              />
              <StatBlock
                label="Over the threshold"
                value={figure(thresholdHeight)}
                unit={thresholdHeight === null ? undefined : "ft"}
                meta={thresholdHeight === null ? "Not recorded" : "Above the touchdown point"}
              />
              <StatBlock
                label="Rollout"
                value={exit === null ? "—" : figure(exit.along - key.along)}
                unit={exit === null ? undefined : "m"}
                meta={exit === null ? "No runway exit recorded" : `Off the runway ${formatMoment(exit.at - key.at)}`}
              />
            </>
          )}
        </div>
      </DebriefCard>

      <DebriefCard title="Approach">
        <PlotStack
          label="Approach against the distance to the runway"
          points={approachPoints(landing)}
          x={distanceToThreshold}
          domain={[reach, Math.min(0, distanceToThreshold(key))]}
          ticks={ticksWithin([0, reach], 6)}
          axis={hasRunway ? "NM to the threshold" : "NM to touchdown"}
          rows={approachRows(landing)}
          configuration={landing.configuration}
          at={replay.at}
          onPick={replay.moveTo}
        />
      </DebriefCard>

      <DebriefCard title="Flare">
        <div className="grid gap-x-8 gap-y-5 @3xl:grid-cols-[minmax(0,1fr)_22rem]">
          <PlotStack
            label="Sink rate, pitch and G around touchdown"
            points={closeUp}
            x={secondsFrom(key.at)}
            domain={seconds}
            ticks={ticksWithin(seconds, 6, (value) => (value > 0 ? `+${value}` : String(value).replace("-", "−")))}
            axis="Seconds from touchdown"
            rows={flareRows(landing)}
            marks={[{ at: 0, label: "Touchdown" }]}
            at={replay.at}
            onPick={replay.moveTo}
          />
          <FlareTable rows={landing.flare} at={replay.at} onPick={replay.moveTo} />
        </div>
      </DebriefCard>

      {hasRunway && onRunway.length > 1 && (
        <DebriefCard title="On the runway">
          <RunwayTrack
            frame={frame}
            points={onRunway}
            keyPoint={key}
            keyLabel="Touchdown"
            speedMarks={speedMarks}
            exit={exit}
            showsTouchdownZone
            at={replay.at}
          />
        </DebriefCard>
      )}
    </>
  );
}
