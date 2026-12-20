import React from "react";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { OperatorFin } from "~/features/operator/components/OperatorFin";
import type { Operator } from "~/features/operator/model/operator.model";
import { RotationStatusBadge } from "~/features/rotation/components/RotationStatusBadge";
import { RotationTimelineChart } from "~/features/rotation/components/Timeline/RotationTimelineChart";
import { rotationTotals } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import { rotationDates, rotationTransitionName } from "~/features/rotation/model/mapper/rotationView.mapper";
import type { Rotation } from "~/features/rotation/model/rotation.model";
import type { TimedLeg } from "~/features/rotation/model/rotationTimeline.model";
import { formatDuration } from "~/shared/lib/time";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_FIGURE, TINTED_MUTED, TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

export type RecordedRotation = {
  rotation: Rotation;
  legs: TimedLeg[];
  operator: Operator | null;
};

type RowProps = RecordedRotation & {
  now: Date;
};

function PilotRotationRow({ rotation, legs, operator, now }: RowProps) {
  const totals = rotationTotals(legs, now);

  return (
    <li>
      <Link
        to={`/rotations/${rotation.id}`}
        viewTransition
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 px-3 py-3.5 transition-colors sm:px-4 hover:bg-gray-50 focus:outline-none focus-visible:bg-gray-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_6rem] dark:hover:bg-gray-800/60 dark:focus-visible:bg-gray-800/60"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="size-8 shrink-0">{operator !== null && <OperatorFin operator={operator} />}</span>
          <span className="min-w-0">
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate font-mono text-sm font-bold text-gray-900 dark:text-white">
                {rotation.name}
              </span>
              {rotation.isCanceled && <RotationStatusBadge status={rotation.status} />}
            </span>
            <span className="mt-0.5 block truncate text-xs text-gray-500 dark:text-gray-400">
              <span className="font-mono">{rotationDates(legs)}</span> · {legs.length}{" "}
              {legs.length === 1 ? "leg" : "legs"}
            </span>
          </span>
        </span>

        <RotationTimelineChart
          legs={legs}
          now={now}
          size="row"
          transitionName={rotationTransitionName(rotation.id)}
          className="max-md:order-last max-md:col-span-2"
        />

        <span className="text-right">
          <span className="block font-mono text-base font-bold text-gray-900 tabular-nums dark:text-white">
            {formatDuration(totals.blockMinutes)}
          </span>
          <FigureLabel>{totals.isActual ? "Block" : "Sched. block"}</FigureLabel>
        </span>
      </Link>
    </li>
  );
}

type Props = {
  rotations: RecordedRotation[];
  now: Date;
};

export function PilotRotationRecord({ rotations, now }: Props) {
  const blockMinutes = rotations.reduce((total, entry) => total + rotationTotals(entry.legs, now).blockMinutes, 0);

  return (
    <TintedCard
      title="Completed"
      aside={
        <span className={TINTED_MUTED}>
          <span className={twMerge(TINTED_FIGURE, "text-xs")}>{rotations.length}</span>{" "}
          {rotations.length === 1 ? "rotation" : "rotations"} ·{" "}
          <span className={twMerge(TINTED_FIGURE, "text-xs")}>{formatDuration(blockMinutes)}</span>
        </span>
      }
    >
      <ul className={twMerge(TINTED_TILE, "divide-y divide-gray-200/80 overflow-hidden dark:divide-gray-800")}>
        {rotations.map((entry) => (
          <PilotRotationRow key={entry.rotation.id} {...entry} now={now} />
        ))}
      </ul>
    </TintedCard>
  );
}
