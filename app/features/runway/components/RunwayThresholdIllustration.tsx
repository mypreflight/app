import React, { useId } from "react";
import { twMerge } from "tailwind-merge";
import { type MarkedRunway, thresholdMarking } from "~/features/runway/model/calculation/thresholdMarking.calculation";
import type { RunwayLamp } from "~/features/runway/model/thresholdMarking.model";

const TONES = [
  "[--surface-hi:var(--color-gray-600)] [--surface-low:var(--color-gray-700)]",
  "[--soil-hi:var(--color-gray-400)] [--soil-low:var(--color-gray-500)]",
  "[--paint:var(--color-gray-100)] [--lamp:var(--color-white)] [--lamp-ring:var(--color-gray-400)]",
  "dark:[--surface-hi:var(--color-gray-700)] dark:[--surface-low:var(--color-gray-800)]",
  "dark:[--soil-hi:var(--color-gray-600)] dark:[--soil-low:var(--color-gray-700)]",
  "dark:[--paint:var(--color-gray-300)] dark:[--lamp:var(--color-gray-200)] dark:[--lamp-ring:var(--color-gray-600)]",
  "[--plate:color-mix(in_oklab,var(--color-indigo-100)_80%,transparent)]",
  "dark:[--plate:color-mix(in_oklab,var(--color-indigo-900)_45%,transparent)]",
].join(" ");

type Props = {
  runway: MarkedRunway;
  className?: string;
};

export function RunwayThresholdIllustration({ runway, className }: Props) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ids = { surface: `${base}-surface`, fade: `${base}-fade`, mask: `${base}-mask`, clip: `${base}-clip` };
  const marking = thresholdMarking(runway);
  const [high, low] = marking.paved ? ["--surface-hi", "--surface-low"] : ["--soil-hi", "--soil-low"];

  return (
    <svg aria-hidden={true} focusable={false} viewBox="0 0 96 128" className={twMerge(TONES, className)}>
      <defs>
        <linearGradient id={ids.surface} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={112}>
          <stop offset={0} style={{ stopColor: `var(${high})` }} />
          <stop offset={1} style={{ stopColor: `var(${low})` }} />
        </linearGradient>
        <linearGradient id={ids.fade} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={26}>
          <stop offset={0} stopColor="#000000" />
          <stop offset={1} stopColor="#ffffff" />
        </linearGradient>
        <mask id={ids.mask} maskUnits="userSpaceOnUse" x={0} y={0} width={96} height={128}>
          <rect width={96} height={128} fill={`url(#${ids.fade})`} />
        </mask>
        <clipPath id={ids.clip}>
          <rect width={96} height={128} rx={12} />
        </clipPath>
      </defs>
      <rect width={96} height={128} rx={12} fill="var(--plate)" />
      <g clipPath={`url(#${ids.clip})`}>
        <g mask={`url(#${ids.mask})`}>
          <path d={marking.pavement} fill={`url(#${ids.surface})`} />
          {marking.paint !== "" && <path d={marking.paint} fill="var(--paint)" />}
          <Lamps lamps={marking.edgeLamps} />
        </g>
        <Lamps lamps={marking.thresholdLamps} />
      </g>
    </svg>
  );
}

type LampsProps = {
  lamps: RunwayLamp[];
};

function Lamps({ lamps }: LampsProps) {
  return lamps.map(({ x, y, radius }) => (
    <circle key={`${x} ${y}`} cx={x} cy={y} r={radius} fill="var(--lamp)" stroke="var(--lamp-ring)" strokeWidth={0.5} />
  ));
}
