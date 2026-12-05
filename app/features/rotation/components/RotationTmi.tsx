import React from "react";
import { DAY_MS, padZero } from "~/shared/lib/time";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

function dayOfYear(date: Date): number {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0);
  const today = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.round((today - startOfYear) / DAY_MS);
}

export function RotationTmi() {
  const tmi = dayOfYear(new Date());

  return (
    <div className="flex items-baseline gap-2">
      <FigureLabel>TMI</FigureLabel>
      <span className="font-mono text-sm font-bold tabular-nums text-gray-900 dark:text-white">{padZero(tmi, 3)}</span>
    </div>
  );
}
