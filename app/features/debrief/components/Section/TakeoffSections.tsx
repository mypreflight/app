import React from "react";
import { PlotStack } from "~/features/debrief/components/Chart/PlotStack";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { DebriefCard } from "~/features/debrief/components/Section/DebriefCard";
import type { Replay } from "~/features/debrief/hooks/useReplay";
import {
  climbRows,
  distanceFlown,
  rotationRows,
  secondsDomain,
  secondsFrom,
} from "~/features/debrief/model/calculation/debriefPlots.calculation";
import { ticksWithin } from "~/features/debrief/model/calculation/plot.calculation";
import type { TakeoffDebrief } from "~/features/debrief/model/debrief.model";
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
  takeoff: TakeoffDebrief;
  replay: Replay;
};

export function TakeoffSections({ takeoff, replay }: Props) {
  const { frame, key, trace, closeUp, peakG, climb, rollLength, widestOnRoll } = takeoff;
  const { runway } = frame;
  const seconds = secondsDomain(closeUp, key.at);
  const reach = distanceFlown(trace[trace.length - 1]);
  const overRunway = trace.filter(({ along }) => along <= frame.pavementEnd);
  const climbSpan = climb === null ? "Not recorded" : `From ${climb.fromHeight} to ${figure(climb.toHeight)} ft`;

  return (
    <>
      <DebriefCard title="Lift-off">
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 @xl:grid-cols-4">
          <StatBlock
            label="Indicated speed"
            value={figure(key.moment.indicatedAirspeed)}
            unit="kt"
            meta={`${formatKnots(key.moment.groundSpeed)} over the ground`}
          />
          <StatBlock label="Pitch" value={formatAngle(key.moment.pitch)} meta={describeBank(key.moment.bank)} />
          <StatBlock
            label="Takeoff roll"
            value={figure(rollLength)}
            unit="m"
            meta={runway === null ? undefined : `${figure((rollLength / runway.length) * 100)}% of the runway's length`}
          />
          <StatBlock
            label="Peak G"
            value={figure(peakG?.moment.gForce ?? null, 2)}
            meta={peakG === null ? undefined : `${formatMoment(peakG.at - key.at)} from lift-off`}
          />
          <StatBlock
            label="Climb rate"
            value={figure(climb?.rate ?? null)}
            unit={climb === null ? undefined : "fpm"}
            meta={climbSpan}
          />
          <StatBlock
            label="Climb gradient"
            value={figure(climb?.gradient ?? null)}
            unit={climb === null ? undefined : "ft/NM"}
            meta={climbSpan}
          />
          {runway !== null && (
            <StatBlock
              label="Farthest off the centreline"
              value={figure(Math.abs(widestOnRoll.right), 1)}
              unit="m"
              meta={`${sideOf(widestOnRoll.right)}, on the roll`}
            />
          )}
        </div>
      </DebriefCard>

      {runway !== null && overRunway.length > 1 && (
        <DebriefCard title="On the runway">
          <RunwayTrack
            frame={frame}
            points={overRunway}
            keyPoint={key}
            keyLabel="Lift-off"
            showsTouchdownZone={false}
            at={replay.at}
          />
        </DebriefCard>
      )}

      <DebriefCard title="Rotation">
        <PlotStack
          label="Height, pitch and G around lift-off"
          points={closeUp}
          x={secondsFrom(key.at)}
          domain={seconds}
          ticks={ticksWithin(seconds, 6, (value) => (value > 0 ? `+${value}` : String(value).replace("-", "−")))}
          axis="Seconds from lift-off"
          rows={rotationRows(takeoff)}
          marks={[{ at: 0, label: "Lift-off" }]}
          at={replay.at}
          onPick={replay.moveTo}
        />
      </DebriefCard>

      <DebriefCard title="Climb">
        <PlotStack
          label="Climb against the distance flown"
          points={trace}
          x={distanceFlown}
          domain={[0, reach]}
          ticks={ticksWithin([0, reach], 6)}
          axis="NM flown from the start of the roll"
          rows={climbRows(takeoff)}
          marks={[{ at: distanceFlown(key), label: "Lift-off" }]}
          configuration={takeoff.configuration}
          at={replay.at}
          onPick={replay.moveTo}
        />
      </DebriefCard>
    </>
  );
}
