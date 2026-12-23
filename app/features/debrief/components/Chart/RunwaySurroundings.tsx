import React from "react";
import type { FramePosition, RunwayGround, TaxiwayExit } from "~/features/debrief/model/debrief.model";

const TAXIWAY_WIDTH_M = 23;
const LEAST_TAXIWAY = 2.5;
const USED_WITHIN_M = 500;

type Props = {
  ground: RunwayGround;
  used: TaxiwayExit | null;
  pixelsPerMetre: number;
  left: (along: number) => number;
  top: (right: number) => number;
};

export function RunwaySurroundings({ ground, used, pixelsPerMetre, left, top }: Props) {
  const line = (path: FramePosition[]) =>
    path
      .map(({ along, right }, index) => `${index === 0 ? "M" : "L"}${left(along).toFixed(1)} ${top(right).toFixed(1)}`)
      .join("");
  const width = Math.max(LEAST_TAXIWAY, TAXIWAY_WIDTH_M * pixelsPerMetre);
  const usedLanes =
    used === null
      ? []
      : ground.taxiways.filter(
          ({ name, path }) =>
            name === used.name &&
            path.some(({ along, right }) => Math.abs(along - used.along) < USED_WITHIN_M && right * used.side >= 0),
        );

  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {ground.aprons.map(({ id, outlines }) => (
        <path
          key={id}
          d={outlines.map((ring) => `${line(ring)}Z`).join("")}
          fillRule="evenodd"
          className="fill-(--chart-apron)"
        />
      ))}
      <path
        d={ground.taxiways.map(({ path }) => line(path)).join("")}
        fill="none"
        strokeWidth={width + 2}
        className="stroke-(--chart-shoulder)"
      />
      <path
        d={ground.taxiways.map(({ path }) => line(path)).join("")}
        fill="none"
        strokeWidth={width}
        className="stroke-(--chart-taxiway)"
      />
      {ground.buildings.map(({ id, outlines }) => (
        <path
          key={id}
          d={outlines.map((ring) => `${line(ring)}Z`).join("")}
          fillRule="evenodd"
          strokeWidth={0.5}
          className="fill-(--chart-other-building) stroke-(--chart-building-edge)"
        />
      ))}
      <path
        d={usedLanes.map(({ path }) => line(path)).join("")}
        fill="none"
        strokeWidth={Math.max(3, width)}
        className="debrief-settle stroke-yellow-300 dark:stroke-yellow-400"
      />
    </g>
  );
}
