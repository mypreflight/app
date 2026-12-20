import type React from "react";
import { twMerge } from "tailwind-merge";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";

type Props = {
  label: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

export function RotationFigure({ label, children, className }: Props) {
  return (
    <div
      className={twMerge(
        "flex min-w-0 flex-col-reverse justify-end gap-1 sm:border-s sm:border-gray-200 sm:px-5 sm:first:border-s-0 sm:first:ps-0 dark:sm:border-gray-800",
        className,
      )}
    >
      <dt className={twMerge(FIGURE_LABEL, "text-pretty sm:whitespace-nowrap")}>{label}</dt>
      <dd className="flex flex-wrap items-baseline gap-x-1.5 font-mono text-xl font-bold leading-7 text-gray-900 tabular-nums sm:text-2xl sm:leading-8 dark:text-white">
        {children}
      </dd>
    </div>
  );
}

type OfProps = {
  children: React.ReactNode;
};

export function RotationFigureOf({ children }: OfProps) {
  return (
    <span className="whitespace-nowrap text-xs font-normal text-gray-500 sm:text-sm dark:text-gray-400">
      {children}
    </span>
  );
}
