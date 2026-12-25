import React from "react";
import type { OutlineFit } from "~/features/airport/model/calculation/outlineFit.calculation";
import type { Coordinates } from "~/shared/models/coordinates";

export const LOCATOR_WIDTH = 64;
export const LOCATOR_HEIGHT = 40;

type Props = {
  outline: OutlineFit | null;
  at: Coordinates | null;
};

export function StandLocator({ outline, at }: Props) {
  if (outline === null) return null;

  const spot = at === null ? null : outline.place(at);

  return (
    <svg
      aria-hidden={true}
      width={LOCATOR_WIDTH}
      height={LOCATOR_HEIGHT}
      viewBox={`0 0 ${LOCATOR_WIDTH} ${LOCATOR_HEIGHT}`}
      className="shrink-0"
    >
      <path
        d={outline.path}
        strokeWidth={0.75}
        className="fill-indigo-50 stroke-indigo-300 dark:fill-indigo-950 dark:stroke-indigo-700"
      />
      {spot !== null && (
        <circle
          cx={spot.x}
          cy={spot.y}
          r={4}
          strokeWidth={1.5}
          className="fill-indigo-600 stroke-white dark:fill-indigo-400 dark:stroke-gray-900"
        />
      )}
    </svg>
  );
}
