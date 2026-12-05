import React from "react";
import { twMerge } from "tailwind-merge";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

type Props = {
  label: string;
  value: React.ReactNode;
  unit?: string;
  meta?: React.ReactNode;
  mono?: boolean;
  align?: "left" | "right";
};

export function StatBlock({ label, value, unit, meta, mono = true, align = "left" }: Props) {
  return (
    <div className={align === "right" ? "text-right" : undefined}>
      <FigureLabel>{label}</FigureLabel>
      <div
        className={twMerge(
          "mt-0.5 text-base font-bold text-gray-900 dark:text-gray-100",
          mono && "font-mono tabular-nums",
        )}
      >
        {value}
        {unit && <span className="ms-0.5 text-xs font-normal text-gray-500 dark:text-gray-400">{unit}</span>}
      </div>
      {meta !== undefined && <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{meta}</div>}
    </div>
  );
}
