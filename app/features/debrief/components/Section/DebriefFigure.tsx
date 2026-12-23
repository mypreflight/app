import React from "react";
import { twMerge } from "tailwind-merge";
import { TINTED_FIGURE, TINTED_MUTED, TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  label: string;
  value: string;
  unit?: string;
  note?: string;
  isTile?: boolean;
  className?: string;
};

export function DebriefFigure({ label, value, unit, note, isTile = false, className }: Props) {
  return (
    <div
      className={twMerge(isTile ? TINTED_TILE : "flex min-w-0 flex-col", "gap-0.5", isTile && "px-3 py-2.5", className)}
    >
      <dt className={TINTED_MUTED}>{label}</dt>
      <dd className="whitespace-nowrap">
        <span className={twMerge(TINTED_FIGURE, "text-base")}>{value}</span>
        {unit !== undefined && (
          <span className="font-mono text-xs font-normal text-gray-500 dark:text-gray-400">{unit}</span>
        )}
      </dd>
      {note !== undefined && <dd className={TINTED_MUTED}>{note}</dd>}
    </div>
  );
}
