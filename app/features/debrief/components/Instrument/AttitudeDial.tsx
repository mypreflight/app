import React, { useId } from "react";

const RADIUS = 28;
const PIXELS_PER_DEGREE = 1.5;
const LADDER = [-10, -5, 5, 10, 15];

type Props = {
  pitch: number | null;
  bank: number | null;
};

export function AttitudeDial({ pitch, bank }: Props) {
  const clipId = `attitude-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const horizon = (pitch ?? 0) * PIXELS_PER_DEGREE;

  return (
    <svg
      viewBox="-32 -32 64 64"
      className="size-11 shrink-0 @min-[20rem]/dials:size-9 @min-[26rem]/dials:size-11"
      aria-hidden={true}
    >
      <clipPath id={clipId}>
        <circle r={RADIUS} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <g transform={`rotate(${-(bank ?? 0)}) translate(0 ${horizon})`}>
          <rect x={-60} y={-90} width={120} height={90} className="fill-sky-500 dark:fill-sky-700" />
          <rect x={-60} y={0} width={120} height={90} className="fill-amber-800 dark:fill-amber-900" />
          <line x1={-60} x2={60} y1={0} y2={0} strokeWidth={1.2} className="stroke-white" />
          {LADDER.map((degrees) => (
            <line
              key={degrees}
              x1={degrees % 10 === 0 ? -9 : -5}
              x2={degrees % 10 === 0 ? 9 : 5}
              y1={-degrees * PIXELS_PER_DEGREE}
              y2={-degrees * PIXELS_PER_DEGREE}
              strokeWidth={0.9}
              className="stroke-white/80"
            />
          ))}
        </g>
      </g>
      <path
        d="M-19 0H-8L-4 4M19 0H8L4 4"
        fill="none"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-gray-900"
      />
      <path
        d="M-19 0H-8L-4 4M19 0H8L4 4"
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-amber-300"
      />
      <circle r={1.6} className="fill-amber-300 stroke-gray-900" strokeWidth={0.8} />
      <circle r={RADIUS + 1.5} fill="none" strokeWidth={3} className="stroke-gray-700 dark:stroke-gray-600" />
      <path d="M0 -26.5L-3 -21.5H3Z" className="fill-white" />
    </svg>
  );
}
