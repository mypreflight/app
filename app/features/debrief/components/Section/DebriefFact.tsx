import React from "react";
import { twMerge } from "tailwind-merge";
import { TINTED_FIGURE, TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  label: string;
  value: string;
  unit?: string;
  note?: string;
};

export function DebriefFact({ label, value, unit, note }: Props) {
  return (
    <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
      <dt className="flex min-w-0 items-baseline gap-x-1.5 text-xs text-gray-900 dark:text-gray-100">
        <span className="shrink-0">{label}</span>
        {note !== undefined && <span className={twMerge(TINTED_MUTED, "min-w-0 truncate")}>{note}</span>}
      </dt>
      <dd className="shrink-0 whitespace-nowrap leading-5">
        <span className={twMerge(TINTED_FIGURE, "text-sm")}>{value}</span>
        {unit !== undefined && <span className="font-mono text-xs text-gray-500 dark:text-gray-400">{unit}</span>}
      </dd>
    </div>
  );
}
