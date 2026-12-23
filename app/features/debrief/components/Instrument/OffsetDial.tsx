import React, { useId } from "react";
import { AircraftAbove } from "~/features/debrief/components/Instrument/AircraftAbove";

const PAVEMENT = 40;

type Props = {
  right: number;
  runwayWidth: number;
};

export function OffsetDial({ right, runwayWidth }: Props) {
  const clipId = `offset-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const across = Math.max(-26, Math.min(26, (right / runwayWidth) * PAVEMENT));

  return (
    <svg
      viewBox="-32 -32 64 64"
      className="size-11 shrink-0 @min-[20rem]/dials:size-9 @min-[26rem]/dials:size-11"
      aria-hidden={true}
    >
      <clipPath id={clipId}>
        <circle r={28} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect x={-32} y={-32} width={64} height={64} className="fill-emerald-600 dark:fill-emerald-800" />
        <rect x={-PAVEMENT / 2} y={-32} width={PAVEMENT} height={64} className="fill-gray-600 dark:fill-gray-700" />
        <path d="M-18 -32V32M18 -32V32" strokeWidth={1.2} className="stroke-white/70" />
        <path d="M0 -30V32" strokeWidth={2} strokeDasharray="8 6" className="stroke-white" />
      </g>
      <line x1={across} x2={across} y1={-28} y2={28} strokeWidth={2.5} className="stroke-sky-300" />
      <g transform={`translate(${across} 2) rotate(-90) scale(1.35)`}>
        <AircraftAbove />
      </g>
      <circle r={29.5} fill="none" strokeWidth={3} className="stroke-gray-700 dark:stroke-gray-600" />
    </svg>
  );
}
