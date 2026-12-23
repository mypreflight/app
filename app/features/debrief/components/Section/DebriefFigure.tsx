import React from "react";
import { twMerge } from "tailwind-merge";
import { TINTED_FIGURE, TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  label: string;
  value: string;
  unit?: string;
  note?: string;
};

export function DebriefFigure({ label, value, unit, note }: Props) {
  return (
    <div className="min-w-0">
      <dt className={twMerge(TINTED_MUTED, "truncate")}>{label}</dt>
      <dd className="flex flex-wrap items-baseline gap-x-2">
        <span className="whitespace-nowrap">
          <span className={twMerge(TINTED_FIGURE, "text-sm")}>{value}</span>
          {unit !== undefined && <span className="font-mono text-xs text-gray-500 dark:text-gray-400">{unit}</span>}
        </span>
        {note !== undefined && (
          <span className={twMerge(TINTED_MUTED, "@min-[60rem]:hidden @min-[88rem]:inline")}>{note}</span>
        )}
      </dd>
    </div>
  );
}
