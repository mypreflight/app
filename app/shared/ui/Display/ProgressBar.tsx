import React from "react";
import { twMerge } from "tailwind-merge";

type Props = {
  label: string;
  percent: number;
  barClassName?: string;
};

export function ProgressBar({ label, percent, barClassName = "bg-indigo-500 dark:bg-indigo-400" }: Props) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"
    >
      <div className={twMerge("h-full rounded-full", barClassName)} style={{ width: `${percent}%` }} />
    </div>
  );
}
