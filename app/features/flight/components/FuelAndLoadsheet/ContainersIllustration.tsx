import React, { useId } from "react";
import { twMerge } from "tailwind-merge";

const CLAY = [
  "[--box-hi:var(--color-gray-300)] [--box-low:var(--color-gray-400)]",
  "[--door-hi:var(--color-gray-400)] [--door-low:var(--color-gray-500)]",
  "[--shade:var(--color-gray-500)] [--shade-deep:var(--color-gray-600)] [--ink:var(--color-gray-700)]",
  "[--hub:var(--color-gray-300)] [--tag:var(--color-gray-100)]",
  "dark:[--box-hi:var(--color-gray-500)] dark:[--box-low:var(--color-gray-600)]",
  "dark:[--door-hi:var(--color-gray-600)] dark:[--door-low:var(--color-gray-700)]",
  "dark:[--shade:var(--color-gray-700)] dark:[--shade-deep:var(--color-gray-800)] dark:[--ink:var(--color-gray-900)]",
  "dark:[--hub:var(--color-gray-500)] dark:[--tag:var(--color-gray-400)]",
  "[--plate:color-mix(in_oklab,var(--color-indigo-100)_80%,transparent)]",
  "dark:[--plate:color-mix(in_oklab,var(--color-indigo-900)_45%,transparent)]",
].join(" ");

const DOLLIES = [6, 62];
const WHEELS = [10, 38];

type GradientProps = {
  id: string;
  from: string;
  to: string;
};

function Gradient({ id, from, to }: GradientProps) {
  return (
    <linearGradient id={id} x1="0.1" y1="0" x2="0.7" y2="1">
      <stop offset="0" style={{ stopColor: `var(${from})` }} />
      <stop offset="1" style={{ stopColor: `var(${to})` }} />
    </linearGradient>
  );
}

type Props = {
  className?: string;
};

export function ContainersIllustration({ className }: Props) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ids = { box: `${base}-box`, door: `${base}-door` };

  return (
    <svg
      aria-hidden={true}
      focusable={false}
      viewBox="0 0 120 60"
      className={twMerge("overflow-visible", CLAY, className)}
    >
      <defs>
        <Gradient id={ids.box} from="--box-hi" to="--box-low" />
        <Gradient id={ids.door} from="--door-hi" to="--door-low" />
      </defs>
      <rect x={0} y={38} width={120} height={22} rx={12} fill="var(--plate)" />
      <path d="M54 47.5H64" stroke="var(--ink)" strokeWidth={1.6} strokeLinecap="round" />
      {DOLLIES.map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path
            d="M1.5 6H46.5Q48 6 48 7.5V42.5Q48 44 46.5 44H13.6Q12.6 44 11.9 43.3L0.7 32.1Q0 31.4 0 30.4V7.5Q0 6 1.5 6Z"
            fill={`url(#${ids.box})`}
          />
          <path d="M14 10.5H44V40H14Z" fill={`url(#${ids.door})`} />
          <path d="M24 10.5V40M34 10.5V40M14 20.3H44M14 30.2H44" stroke="var(--shade-deep)" strokeWidth={0.9} />
          <path d="M4 10.5H10.5V17H4Z" fill="var(--tag)" />
          <path d="M4 20.5H10.5M4 23.5H10.5M4 26.5H10.5" stroke="var(--shade)" strokeWidth={0.9} />
          <path d="M0 8.3H48" stroke="var(--shade)" strokeWidth={0.8} strokeOpacity={0.7} />
          <rect x={0} y={45} width={48} height={4} rx={1} fill="var(--ink)" />
          {WHEELS.map((wheel) => (
            <g key={wheel}>
              <circle cx={wheel} cy={51.5} r={4.5} fill="var(--ink)" />
              <circle cx={wheel} cy={51.5} r={1.9} fill="var(--hub)" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
