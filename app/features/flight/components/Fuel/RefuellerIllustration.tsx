import React, { useId } from "react";
import { twMerge } from "tailwind-merge";

const CLAY = [
  "[--body-hi:var(--color-gray-300)] [--body-low:var(--color-gray-400)]",
  "[--box-hi:var(--color-gray-400)] [--box-low:var(--color-gray-500)]",
  "[--shade:var(--color-gray-500)] [--shade-deep:var(--color-gray-600)] [--ink:var(--color-gray-700)]",
  "[--hub:var(--color-gray-300)] [--lamp:var(--color-gray-200)]",
  "dark:[--body-hi:var(--color-gray-500)] dark:[--body-low:var(--color-gray-600)]",
  "dark:[--box-hi:var(--color-gray-600)] dark:[--box-low:var(--color-gray-700)]",
  "dark:[--shade:var(--color-gray-700)] dark:[--shade-deep:var(--color-gray-800)] dark:[--ink:var(--color-gray-900)]",
  "dark:[--hub:var(--color-gray-500)] dark:[--lamp:var(--color-gray-300)]",
  "[--plate:color-mix(in_oklab,var(--color-indigo-100)_80%,transparent)]",
  "dark:[--plate:color-mix(in_oklab,var(--color-indigo-900)_45%,transparent)]",
].join(" ");

const WHEELS = [30, 46, 116];
const WHEEL_Y = 49;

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

export function RefuellerIllustration({ className }: Props) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ids = { body: `${base}-body`, box: `${base}-box` };

  return (
    <svg
      aria-hidden={true}
      focusable={false}
      viewBox="0 0 132 60"
      className={twMerge("overflow-visible", CLAY, className)}
    >
      <defs>
        <Gradient id={ids.body} from="--body-hi" to="--body-low" />
        <Gradient id={ids.box} from="--box-hi" to="--box-low" />
      </defs>
      <rect x={0} y={38} width={132} height={22} rx={12} fill="var(--plate)" />
      <rect x={4} y={42} width={124} height={4} rx={1} fill="var(--ink)" />
      <rect x={4} y={21} width={17} height={23} rx={1.5} fill={`url(#${ids.box})`} />
      <rect x={6.5} y={23.5} width={12} height={15} rx={1} fill="var(--ink)" />
      <circle cx={12.5} cy={31} r={5} fill="var(--shade)" />
      <circle cx={12.5} cy={31} r={3.4} fill="none" stroke="var(--ink)" strokeWidth={1.1} />
      <circle cx={12.5} cy={31} r={1.2} fill="var(--hub)" />
      <rect x={94} y={19} width={7} height={25} rx={1} fill="var(--shade)" />
      <path d="M94 23.5H101M94 28H101M94 32.5H101" stroke="var(--shade-deep)" strokeWidth={0.8} />
      <path d="M29 13H86Q94 13 94 27.5Q94 42 86 42H29Q21 42 21 27.5Q21 13 29 13Z" fill={`url(#${ids.body})`} />
      <path
        d="M28 13.6Q23.6 20 23.6 27.5Q23.6 35 28 41.4M87 13.6Q91.4 20 91.4 27.5Q91.4 35 87 41.4"
        fill="none"
        stroke="var(--shade)"
        strokeWidth={0.8}
        strokeOpacity={0.7}
      />
      <rect x={23} y={31} width={69} height={2.4} fill="var(--shade)" />
      <rect x={81.5} y={18.5} width={5} height={5} rx={0.8} transform="rotate(45 84 21)" fill="var(--shade-deep)" />
      <rect x={38} y={10.5} width={8} height={2.8} rx={1} fill="var(--shade-deep)" />
      <rect x={58} y={10.5} width={8} height={2.8} rx={1} fill="var(--shade-deep)" />
      <path
        d="M26 6.5H90M27 6.5V13M47 6.5V13M68 6.5V13M89 6.5V13"
        stroke="var(--shade)"
        strokeWidth={1.1}
        strokeLinecap="round"
        fill="none"
      />
      <rect x={56} y={43} width={24} height={7} rx={1} fill="var(--shade)" />
      <path d="M68 43.5V49.5" stroke="var(--shade-deep)" strokeWidth={0.8} />
      <path d="M101 47V16Q101 12 105 12H124Q128.5 12 129 16.5L129.5 47Z" fill={`url(#${ids.body})`} />
      <path d="M104 15.5H121.5Q124.5 15.5 125.5 18.5L126.5 29H104Z" fill="var(--ink)" />
      <path d="M103.5 31.5V45" stroke="var(--shade)" strokeWidth={0.8} />
      <rect x={105.5} y={33} width={5} height={1.4} rx={0.7} fill="var(--shade)" />
      <rect x={112} y={9.5} width={5} height={2.5} rx={1} fill="var(--shade)" />
      <path d="M129 18L131.5 17" stroke="var(--ink)" strokeWidth={1} />
      <rect x={131} y={13.5} width={2} height={8} rx={0.8} fill="var(--ink)" />
      <rect x={125} y={41} width={6} height={6} rx={1} fill="var(--ink)" />
      <rect x={127.5} y={36} width={2.4} height={2.6} rx={0.6} fill="var(--lamp)" />
      <rect x={105} y={45.5} width={10} height={2} rx={0.6} fill="var(--shade-deep)" />
      {WHEELS.map((x) => (
        <g key={x}>
          <circle cx={x} cy={WHEEL_Y} r={7} fill="var(--ink)" />
          <circle cx={x} cy={WHEEL_Y} r={3.4} fill="var(--hub)" />
          <circle cx={x} cy={WHEEL_Y} r={1.3} fill="var(--shade)" />
        </g>
      ))}
      <rect x={21} y={40.5} width={34} height={2.6} rx={1.3} fill="var(--shade-deep)" />
    </svg>
  );
}
