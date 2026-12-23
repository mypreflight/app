import React, { type CSSProperties } from "react";
import { twMerge } from "tailwind-merge";
import { PLOT_TONES } from "~/features/debrief/components/Chart/plotTone";
import { InstrumentCase } from "~/features/debrief/components/Instrument/InstrumentCase";
import type { PlotDomain, PlotTone } from "~/features/debrief/model/plot.model";

const RADIUS = 18;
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
    <InstrumentCase>
      <path d={arc(START_DEGREES, START_DEGREES + SWEEP_DEGREES)} fill="none" strokeWidth={4} stroke="var(--track)" />
      {value !== null && (
        <path
          d={arc(angle(from), angle(value))}
          pathLength={1}
          fill="none"
          strokeWidth={4}
          style={{ "--arc-from": value < from ? -1 : 1 } as CSSProperties}
          className={twMerge("debrief-arc", colours.stroke)}
        />
      )}
      {steps.map((reading) => (
        <path
          key={reading}
          d="M0 -14.5V-11.5"
          transform={`rotate(${angle(reading)})`}
          strokeWidth={1}
          stroke="var(--lamp)"
        />
      ))}
      {second !== null && (
        <path d="M0 -15.5L-3 -9.5H3Z" transform={`rotate(${angle(second)})`} className={colours.fill} />
      )}
      {value !== null && (
        <path
          d="M-1.7 4L-0.8 -17H0.8L1.7 4Z"
          style={{ transform: `rotate(${angle(value)}deg)`, "--turn-from": `${angle(from)}deg` } as CSSProperties}
          fill="var(--lamp)"
          className="debrief-turn"
        />
      )}
      <circle r={3} fill="var(--lamp)" />
      <circle r={1.2} fill="var(--ink)" />
    </InstrumentCase>
  );
}
