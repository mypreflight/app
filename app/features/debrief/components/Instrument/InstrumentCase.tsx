import React, { type ReactNode, useId } from "react";
import { INSTRUMENT_CLAY } from "~/features/debrief/components/Instrument/instrumentClay";

const SCREWS = [
  [-22.5, -26.5],
  [22.5, -26.5],
  [-22.5, 18.5],
  [22.5, 18.5],
];

type Props = {
  children: ReactNode;
};

export function InstrumentCase({ children }: Props) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");

  return (
    <svg viewBox="-32 -32 64 64" className={INSTRUMENT_CLAY} aria-hidden={true} focusable={false}>
      <defs>
        <linearGradient id={`${base}-box`} x1="0.1" y1="0" x2="0.7" y2="1">
          <stop offset="0" style={{ stopColor: "var(--box-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--box-low)" }} />
        </linearGradient>
        <clipPath id={`${base}-face`}>
          <circle cy={-4} r={21.5} />
        </clipPath>
      </defs>
      <rect x={-32} y={10} width={64} height={22} rx={11} fill="var(--plate)" />
      <rect x={-19} y={23} width={38} height={4} rx={1} fill="var(--ink)" />
      <rect x={-27} y={-31} width={54} height={54} rx={8} fill={`url(#${base}-box)`} />
      {SCREWS.map(([x, y]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r={1.7} fill="var(--shade)" />
      ))}
      <circle cy={-4} r={24} fill="var(--shade-deep)" />
      <circle cy={-4} r={21.5} fill="var(--face)" />
      <g clipPath={`url(#${base}-face)`}>
        <g transform="translate(0 -4)">{children}</g>
      </g>
    </svg>
  );
}
