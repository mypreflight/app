import React from "react";
import { twMerge } from "tailwind-merge";
import { PlotStack } from "~/features/debrief/components/Chart/PlotStack";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { DebriefFigure } from "~/features/debrief/components/Section/DebriefFigure";
import { RunwayCard } from "~/features/debrief/components/Section/RunwayCard";
import {
  climbRows,
  distanceFlown,
  rotationRows,
  secondsDomain,
  secondsFrom,
  secondsTicks,
} from "~/features/debrief/model/calculation/debriefPlots.calculation";
import { ticksWithin } from "~/features/debrief/model/calculation/plot.calculation";
import type { TakeoffDebrief } from "~/features/debrief/model/debrief.model";
import { figure, sideOf } from "~/features/debrief/model/mapper/debriefFigures.mapper";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

const CHART_TILE = "p-3";

type Props = {
  takeoff: TakeoffDebrief;
  airport: string;
  at: number;
  onPick: (at: number) => void;
};

export function TakeoffSections({ takeoff, airport, at, onPick }: Props) {
  const { frame, key, trace, closeUp, climb, widestOnRoll } = takeoff;
  const seconds = secondsDomain(closeUp, key.at);
  const reach = distanceFlown(trace[trace.length - 1]);
  const overRunway = trace.filter(({ along }) => along <= frame.pavementEnd);

  return (
    <>
      {frame.runway !== null && overRunway.length > 1 && (
        <RunwayCard
          runway={frame.runway}
          airport={airport}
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
            at={at}
          />
        </RunwayCard>
      )}

      <TintedCard title="Rotation">
        <div className={twMerge(TINTED_TILE, CHART_TILE)}>
          <PlotStack
            label="Height, pitch and G around lift-off"
            points={closeUp}
            x={secondsFrom(key.at)}
            domain={seconds}
            ticks={secondsTicks(seconds)}
            axis="Seconds from lift-off"
            rows={rotationRows(takeoff)}
            marks={[{ at: 0, label: "Lift-off" }]}
            at={at}
            onPick={onPick}
          />
        </div>
      </TintedCard>

      <TintedCard title="Climb">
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
            domain={[0, reach]}
            ticks={ticksWithin([0, reach], 6)}
            axis="NM flown from the start of the roll"
            rows={climbRows(takeoff)}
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
