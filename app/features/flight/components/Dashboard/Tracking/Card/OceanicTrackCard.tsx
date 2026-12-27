import { EntryTimeFigure } from "~/features/flight/components/Dashboard/Tracking/Card/EntryTimeFigure";
import { FixTable } from "~/features/flight/components/Dashboard/Tracking/Card/FixTable";
import { NextStepRow } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/NextStepRow";
import type { SetEntryTime } from "~/features/flight/hooks/useOceanicEntry";
import type { OceanicEntry } from "~/features/flight/model/oceanicEntry.model";
import {
  type OceanicCrossing,
  OceanicDirection,
  OceanicRouting,
  type PlannedRouteFix,
} from "~/features/route/model/route.model";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

const DIRECTIONS: Record<OceanicDirection, string> = {
  [OceanicDirection.East]: "Eastbound",
  [OceanicDirection.West]: "Westbound",
};

type Props = {
  crossing: OceanicCrossing;
  fixes: PlannedRouteFix[];
  entry: OceanicEntry | null;
  now: Date;
  onSetEntry: SetEntryTime;
  /** While the flight is on the crossing, the card also offers what moves it on. */
  hasNextStep: boolean;
};

/** The track's letter as a pilot looks for it; a random route has none and shows its waypoints alone. */
export function OceanicTrackCard({ crossing, fixes, entry, now, onSetEntry, hasNextStep }: Props) {
  const letter = crossing.routing === OceanicRouting.Track ? crossing.trackId : null;

  return (
    <TintedCard
      title={letter === null ? "Random route" : "Oceanic track"}
      aside={crossing.direction !== null && <span className={TINTED_MUTED}>{DIRECTIONS[crossing.direction]}</span>}
    >
      <div className="flex items-center gap-4">
        {letter !== null && (
          <p className="flex h-20 min-w-20 shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-3 font-mono text-6xl font-bold text-white dark:bg-indigo-500">
            <span className="sr-only">Track </span>
            {letter}
          </p>
        )}
        {entry !== null && <EntryTimeFigure entry={entry} now={now} onSet={onSetEntry} />}
      </div>
      {crossing.routing === OceanicRouting.TrackGeometry && crossing.trackId !== null && (
        <p className={TINTED_MUTED}>Along track {crossing.trackId}'s waypoints, not cleared on the track.</p>
      )}
      {fixes.length > 0 && <FixTable fixes={fixes} now={now} />}
      {hasNextStep && <NextStepRow />}
    </TintedCard>
  );
}
