import React from "react";
import { AircraftAbove } from "~/features/debrief/components/Instrument/AircraftAbove";
import { InstrumentCase } from "~/features/debrief/components/Instrument/InstrumentCase";

const PAVEMENT = 30;
const FARTHEST = 19;

type Props = {
  right: number;
  runwayWidth: number;
};

export function OffsetDial({ right, runwayWidth }: Props) {
  const across = Math.max(-FARTHEST, Math.min(FARTHEST, (right / runwayWidth) * PAVEMENT));

  return (
    <InstrumentCase>
      <rect x={-30} y={-30} width={60} height={60} fill="var(--sky)" />
      <rect x={-PAVEMENT / 2} y={-30} width={PAVEMENT} height={60} fill="var(--face)" />
      <path d="M-13.2 -30V30M13.2 -30V30" strokeWidth={0.9} stroke="var(--track)" />
      <path d="M0 -26V30" strokeWidth={1.6} strokeDasharray="6 4.5" stroke="var(--lamp)" />
      <g style={{ transform: `rotate(0deg) translate(${across}px, 0)` }} className="debrief-lean">
        <line x1={0} x2={0} y1={-24} y2={24} strokeWidth={2.4} className="stroke-sky-500" />
        <g transform="translate(0 2) rotate(-90) scale(1.05)">
          <AircraftAbove />
        </g>
      </g>
    </InstrumentCase>
  );
}
