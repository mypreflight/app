import React from "react";
import { twMerge } from "tailwind-merge";

export function formatTons(value: number): string {
  return value.toFixed(2);
}

type FigureProps = {
  value: number;
  unit?: string;
  className?: string;
  format?: (value: number) => string;
  tight?: boolean;
};

export function Figure({ value, unit = "t", className, format = formatTons, tight = false }: FigureProps) {
  return (
    <span className={twMerge("font-mono tabular-nums text-sm text-gray-700 dark:text-gray-300", className)}>
      {format(value)}
      <span className={twMerge("text-xs font-normal opacity-60", !tight && "ms-0.5")}>{unit}</span>
    </span>
  );
}

type Props = {
  label: string;
  value: number;
  note?: string;
  unit?: string;
  duration?: string;
  subtotal?: boolean;
  total?: boolean;
  addition?: boolean;
  format?: (value: number) => string;
  tight?: boolean;
};

export function BuildUpLine({
  label,
  value,
  note,
  unit = "t",
  duration,
  subtotal,
  total,
  addition,
  format,
  tight,
}: Props) {
  return (
    <div
      className={twMerge(
        "flex items-baseline justify-between gap-2 py-0.5",
        (subtotal || total) && "mt-0.5 pt-1.5",
        subtotal && "border-t border-gray-200 dark:border-gray-800",
        total && "border-t-2 border-gray-300 dark:border-gray-700",
      )}
    >
      <span
        className={twMerge(
          "flex items-baseline gap-1.5 text-xs text-gray-500 dark:text-gray-400",
          (subtotal || total) && "font-semibold text-gray-700 dark:text-gray-200",
        )}
      >
        {addition && <span>+</span>}
        {label}
        {note && (
          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-semibold normal-case tracking-normal text-gray-500 dark:bg-gray-800 dark:text-gray-400">
            {note}
          </span>
        )}
      </span>
      <span className="flex items-baseline gap-3">
        <Figure
          value={value}
          unit={unit}
          format={format}
          tight={tight}
          className={twMerge(
            addition && "text-gray-500 dark:text-gray-400",
            subtotal && "font-bold text-gray-800 dark:text-gray-100",
            total && "text-lg font-bold text-gray-900 dark:text-white",
          )}
        />
        {duration && (
          <span className="min-w-12 text-right font-mono tabular-nums text-xs text-gray-500 dark:text-gray-400">
            {duration}
          </span>
        )}
      </span>
    </div>
  );
}

type SplitEntry = {
  caption: string;
  value: number;
};

type BuildUpSplitLineProps = {
  label: string;
  entries: SplitEntry[];
  tight?: boolean;
};

export function BuildUpSplitLine({ label, entries, tight }: BuildUpSplitLineProps) {
  return (
    <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-3 border-t border-gray-200 py-0.5 pt-1.5 dark:border-gray-800">
      <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">{label}</span>
      <span className="flex flex-wrap items-baseline justify-end gap-x-4">
        {entries.map(({ caption, value }) => (
          <span key={caption} className="flex items-baseline gap-1.5">
            <span className="text-xs text-gray-500 dark:text-gray-400">{caption}</span>
            <Figure value={value} tight={tight} className="font-bold text-gray-800 dark:text-gray-100" />
          </span>
        ))}
      </span>
    </div>
  );
}
