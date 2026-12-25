import React, { type ReactNode } from "react";
import { twMerge } from "tailwind-merge";

const TONES = [
  "[--pale:var(--color-gray-200)] [--wall:var(--color-gray-300)] [--trim:var(--color-gray-400)]",
  "[--frame:var(--color-gray-500)] [--ink:var(--color-gray-600)]",
  "[--paper:var(--color-white)] [--rule:var(--color-gray-300)] [--behind:var(--color-white)]",
  "[--missing:var(--color-indigo-400)] [--mark:var(--color-indigo-700)]",
  "dark:[--pale:var(--color-gray-500)] dark:[--wall:var(--color-gray-600)] dark:[--trim:var(--color-gray-500)]",
  "dark:[--frame:var(--color-gray-700)] dark:[--ink:var(--color-gray-800)]",
  "dark:[--paper:var(--color-gray-600)] dark:[--rule:var(--color-gray-500)] dark:[--behind:var(--color-gray-900)]",
  "dark:[--missing:var(--color-indigo-500)] dark:[--mark:var(--color-indigo-400)]",
  "[--plate:color-mix(in_oklab,var(--color-indigo-100)_80%,transparent)]",
  "dark:[--plate:color-mix(in_oklab,var(--color-indigo-900)_45%,transparent)]",
].join(" ");

type Props = {
  className?: string;
  children: ReactNode;
};

export function EmptyRowIllustration({ className, children }: Props) {
  return (
    <svg aria-hidden={true} focusable={false} viewBox="0 0 200 120" fill="none" className={twMerge(TONES, className)}>
      <rect x={6} y={84} width={188} height={30} rx={12} fill="var(--plate)" />
      <rect x={16} y={99} width={168} height={3} rx={1.5} fill="var(--trim)" />
      {children}
    </svg>
  );
}
