import React from "react";
import { twMerge } from "tailwind-merge";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";

export const FIXED_FIGURE = "font-mono text-sm font-medium tabular-nums text-gray-800 dark:text-gray-100";
export const FIXED_SUFFIX = "ms-1 text-xs font-normal text-gray-500 dark:text-gray-400";
export const FIXED_LABEL = `whitespace-nowrap ${FIGURE_LABEL}`;
export const FIX_GRID =
  "grid grid-cols-2 gap-x-2 gap-y-1.5 min-[360px]:grid-cols-[1fr_1.1fr_1.25fr_3.75rem] in-data-map-window:gap-y-2.5 min-[360px]:in-data-map-window:grid-cols-[1fr_1.1fr_1.25fr_4.25rem]";
/** In a map's window a figure reads as large as an airport's do there. */
const IN_A_WINDOW = "in-data-map-window:text-base/6 in-data-map-window:font-bold";

type Props = {
  label: string;
  value: React.ReactNode;
  suffix?: string | null;
  icon?: React.ReactNode;
  valueClassName?: string;
  className?: string;
};

export function FixFigure({ label, value, suffix, icon, valueClassName, className }: Props) {
  return (
    <div className={className}>
      <dt className={FIXED_LABEL}>{label}</dt>
      <dd className={twMerge(FIXED_FIGURE, IN_A_WINDOW, "whitespace-nowrap", valueClassName)}>
        {icon}
        {value}
        {suffix && value !== ABSENT && <span className={FIXED_SUFFIX}>{suffix}</span>}
      </dd>
    </div>
  );
}
