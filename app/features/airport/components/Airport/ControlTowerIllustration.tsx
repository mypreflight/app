import React, { useId } from "react";
import { twMerge } from "tailwind-merge";

const TONES = [
  "[--wall-hi:var(--color-gray-300)] [--wall-low:var(--color-gray-400)]",
  "[--cab-hi:var(--color-gray-400)] [--cab-low:var(--color-gray-500)]",
  "[--trim:var(--color-gray-500)] [--frame:var(--color-gray-600)] [--ink:var(--color-gray-700)]",
  "[--beacon:var(--color-gray-200)]",
  "dark:[--wall-hi:var(--color-gray-500)] dark:[--wall-low:var(--color-gray-600)]",
  "dark:[--cab-hi:var(--color-gray-600)] dark:[--cab-low:var(--color-gray-700)]",
  "dark:[--trim:var(--color-gray-700)] dark:[--frame:var(--color-gray-800)] dark:[--ink:var(--color-gray-900)]",
  "dark:[--beacon:var(--color-gray-300)]",
  "[--plate:color-mix(in_oklab,var(--color-indigo-100)_80%,transparent)]",
  "dark:[--plate:color-mix(in_oklab,var(--color-indigo-900)_45%,transparent)]",
].join(" ");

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

export function ControlTowerIllustration({ className }: Props) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ids = { wall: `${base}-wall`, cab: `${base}-cab` };

  return (
    <svg
      aria-hidden={true}
      focusable={false}
      viewBox="0 0 112 60"
      className={twMerge("overflow-visible", TONES, className)}
    >
      <defs>
        <Gradient id={ids.wall} from="--wall-hi" to="--wall-low" />
        <Gradient id={ids.cab} from="--cab-hi" to="--cab-low" />
      </defs>
      <rect x={0} y={38} width={112} height={22} rx={12} fill="var(--plate)" />
      <rect x={4} y={25} width={66} height={3} rx={1} fill="var(--trim)" />
      <rect x={6} y={28} width={62} height={24} rx={1.5} fill={`url(#${ids.wall})`} />
      <rect x={10} y={31.5} width={54} height={6} rx={1} fill="var(--ink)" />
      <path
        d="M19 31.5V37.5M28 31.5V37.5M37 31.5V37.5M46 31.5V37.5M55 31.5V37.5"
        stroke="var(--trim)"
        strokeWidth={0.8}
      />
      <rect x={31} y={42} width={10} height={10} rx={1} fill="var(--frame)" />
      <path d="M36 42V52" stroke="var(--trim)" strokeWidth={0.8} />
      <path d="M79 18H87L88.6 52H77.4Z" fill={`url(#${ids.wall})`} />
      <rect x={81.2} y={24} width={3.6} height={2.2} rx={0.6} fill="var(--trim)" />
      <rect x={81.2} y={33} width={3.6} height={2.2} rx={0.6} fill="var(--trim)" />
      <rect x={81.2} y={42} width={3.6} height={2.2} rx={0.6} fill="var(--trim)" />
      <rect x={71} y={16} width={24} height={2.6} rx={0.8} fill={`url(#${ids.cab})`} />
      <path d="M70 6H96L93 16H73Z" fill="var(--ink)" />
      <path d="M76.5 6L77.5 16M83 6V16M89.5 6L88.5 16" stroke="var(--trim)" strokeWidth={0.8} />
      <path d="M72 6H94L91.5 2.6H74.5Z" fill="var(--trim)" />
      <path d="M83 2.6V-4" stroke="var(--frame)" strokeWidth={1.1} strokeLinecap="round" />
      <rect x={82} y={-6.2} width={2} height={2.2} rx={0.6} fill="var(--beacon)" />
      <rect x={4} y={51} width={104} height={2.4} rx={1.2} fill="var(--trim)" />
    </svg>
  );
}
