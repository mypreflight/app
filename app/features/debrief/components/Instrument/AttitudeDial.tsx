import React from "react";
import { InstrumentCase } from "~/features/debrief/components/Instrument/InstrumentCase";

const PIXELS_PER_DEGREE = 1.2;
const LADDER = [-10, -5, 5, 10, 15];

type Props = {
  pitch: number | null;
  bank: number | null;
};

export function AttitudeDial({ pitch, bank }: Props) {
  return (
    <InstrumentCase>
      <g
        style={{ transform: `rotate(${-(bank ?? 0)}deg) translate(0, ${(pitch ?? 0) * PIXELS_PER_DEGREE}px)` }}
        className="debrief-lean"
      >
        <rect x={-50} y={-80} width={100} height={80} fill="var(--sky)" />
        <rect x={-50} y={0} width={100} height={80} fill="var(--soil)" />
        <path d="M-50 0H50" strokeWidth={1.4} stroke="var(--lamp)" />
        {LADDER.map((degrees) => (
          <path
            key={degrees}
            d={`M${degrees % 10 === 0 ? -8 : -4.5} ${-degrees * PIXELS_PER_DEGREE}h${degrees % 10 === 0 ? 16 : 9}`}
            strokeWidth={1}
            stroke={degrees > 0 ? "var(--ink)" : "var(--lamp)"}
          />
        ))}
      </g>
      <path
        d="M-16 0H-7L-3.5 3.5M16 0H7L3.5 3.5"
        fill="none"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-teal-500 dark:stroke-teal-400"
      />
      <circle r={1.8} className="fill-teal-500 dark:fill-teal-400" />
    </InstrumentCase>
  );
}
