import React from "react";
import { onExit } from "~/features/debrief/model/calculation/runwayGround.calculation";
import type { RunwayFrame, RunwayGround, TaxiwayExit } from "~/features/debrief/model/debrief.model";

const CHARACTER_WIDTH = 7.3;
const SIGN_HEIGHT = 15;
const FROM_RUNWAY = 11;
const USED_FROM_RUNWAY = 17;
const LEAST_GAP = 9;
const SIGN_MARGIN = 1.5;

type Props = {
  ground: RunwayGround;
  frame: RunwayFrame;
  used: TaxiwayExit | null;
  left: (along: number) => number;
  top: (right: number) => number;
  pixelsPerMetre: number;
  width: number;
  upper: number;
  lower: number;
};

type PlacedSign = TaxiwayExit & {
  middle: number;
  level: number;
  half: number;
};

export function ExitSigns({ ground, frame, used, left, top, pixelsPerMetre, width, upper, lower }: Props) {
  const ordered = used === null ? ground.exits : [used, ...ground.exits.filter(({ key }) => key !== used.key)];
  const signs: PlacedSign[] = [];
  const within = SIGN_HEIGHT / 2 + SIGN_MARGIN;

  for (const exit of ordered) {
    const isUsed = exit.key === used?.key;
    const place = onExit(exit, ground, frame, (isUsed ? USED_FROM_RUNWAY : FROM_RUNWAY) / pixelsPerMetre);
    const middle = left(place.along);
    const half = (exit.name.length * CHARACTER_WIDTH) / 2 + (isUsed ? 5 : 0);
    const isFree = signs.every(
      (other) => other.side !== exit.side || Math.abs(other.middle - middle) > other.half + half + LEAST_GAP,
    );

    if (isFree && middle > half && middle < width - half) {
      signs.push({
        ...exit,
        middle,
        level: Math.min(lower - within, Math.max(upper + within, top(place.right))),
        half,
      });
    }
  }

  return (
    <g className="text-xs">
      {signs.map(({ key, name, middle, level: at, half }) => {
        const isUsed = key === used?.key;

        return (
          <g key={key}>
            {isUsed && (
              <rect
                x={middle - half}
                y={at - SIGN_HEIGHT / 2}
                width={half * 2}
                height={SIGN_HEIGHT}
                rx={2.5}
                strokeWidth={1}
                className="fill-yellow-300 stroke-gray-900 dark:fill-yellow-400"
              />
            )}
            <text
              x={middle}
              y={at}
              dy="0.35em"
              textAnchor="middle"
              strokeWidth={isUsed ? 0 : 3}
              className={
                isUsed ? "fill-gray-900 font-bold" : "fill-(--chart-name) stroke-(--chart-ground) [paint-order:stroke]"
              }
            >
              {name}
            </text>
          </g>
        );
      })}
    </g>
  );
}
