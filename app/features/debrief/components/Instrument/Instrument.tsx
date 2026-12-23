import React, { type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";
import { TINTED_FIGURE, TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  label: string;
  value: string;
  unit?: string;
  note?: string;
  children: ReactNode;
};

export function Instrument({ label, value, unit, note, children }: Props) {
  return (
    <div className="flex min-w-0 items-center gap-1 @min-[26rem]/dials:gap-1.5">
      {children}
      <dl className="min-w-0">
        <dt className={twMerge(FIGURE_LABEL, "block truncate leading-3.5")}>{label}</dt>
        <dd className="whitespace-nowrap leading-4">
          <span className={twMerge(TINTED_FIGURE, "text-sm/4")}>{value}</span>
          {unit !== undefined && <span className="font-mono text-xs text-gray-500 dark:text-gray-400">{unit}</span>}
        </dd>
        {note !== undefined && <dd className={twMerge(TINTED_MUTED, "truncate leading-3.5")}>{note}</dd>}
      </dl>
    </div>
  );
}
