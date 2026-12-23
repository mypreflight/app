import React from "react";
import { PLOT_TONES } from "~/features/debrief/components/Chart/plotTone";
import type { PlotDomain, PlotTone } from "~/features/debrief/model/plot.model";

const RADIUS = 25;
const START_DEGREES = -135;
const SWEEP_DEGREES = 270;

type Props = {
  tone: PlotTone;
  domain: PlotDomain;
  step: number;
  from: number;
  value: number | null;
  second?: number | null;
};

function place(degrees: number, radius: number): [number, number] {
  const radians = (degrees * Math.PI) / 180;

  return [Math.sin(radians) * radius, -Math.cos(radians) * radius];
}

function arc(from: number, to: number): string {
  const [low, high] = from < to ? [from, to] : [to, from];
  const [startX, startY] = place(low, RADIUS);
  const [endX, endY] = place(high, RADIUS);

  return `M${startX.toFixed(2)} ${startY.toFixed(2)}A${RADIUS} ${RADIUS} 0 ${high - low > 180 ? 1 : 0} 1 ${endX.toFixed(2)} ${endY.toFixed(2)}`;
}

export function ArcDial({ tone, domain, step, from, value, second = null }: Props) {
  const [least, most] = domain;
  const angle = (reading: number) =>
    START_DEGREES + ((Math.min(most, Math.max(least, reading)) - least) / (most - least)) * SWEEP_DEGREES;
  const steps = Array.from({ length: Math.round((most - least) / step) + 1 }, (_, index) => least + index * step);
  const colours = PLOT_TONES[tone];

  return (
    <svg
      viewBox="-32 -32 64 64"
      className="size-11 shrink-0 @min-[20rem]/dials:size-9 @min-[26rem]/dials:size-11"
      aria-hidden={true}
    >
      <circle r={29.5} strokeWidth={3} className="fill-white stroke-gray-700 dark:fill-gray-900 dark:stroke-gray-600" />
      <path
        d={arc(START_DEGREES, START_DEGREES + SWEEP_DEGREES)}
        fill="none"
        strokeWidth={4}
        className="stroke-gray-200 dark:stroke-gray-700"
      />
      {value !== null && (
        <path d={arc(angle(from), angle(value))} fill="none" strokeWidth={4} className={colours.stroke} />
      )}
      {steps.map((reading) => {
        const [outerX, outerY] = place(angle(reading), 22);
        const [innerX, innerY] = place(angle(reading), 18.5);

        return (
          <line
            key={reading}
            x1={outerX}
            y1={outerY}
            x2={innerX}
            y2={innerY}
            strokeWidth={1}
            className="stroke-gray-500 dark:stroke-gray-400"
          />
        );
      })}
      {second !== null && (
        <path
          d="M0 -21.5L-3 -15H3Z"
          transform={`rotate(${angle(second)})`}
          strokeWidth={1}
          className={`fill-white dark:fill-gray-900 ${colours.stroke}`}
        />
      )}
      {value !== null && (
        <path
          d="M-1.6 4L-0.7 -20H0.7L1.6 4Z"
          transform={`rotate(${angle(value)})`}
          className="fill-gray-900 dark:fill-white"
        />
      )}
      <circle r={3} className="fill-gray-900 dark:fill-white" />
    </svg>
  );
}
