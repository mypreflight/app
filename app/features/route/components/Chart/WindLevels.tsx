import React from "react";
import { twMerge } from "tailwind-merge";
import { FIXED_FIGURE, FIXED_SUFFIX } from "~/features/route/components/Chart/FixFigure";
import { formatCelsius, formatWind } from "~/features/route/model/mapper/routeFigures.mapper";
import type { PlannedRouteFix } from "~/features/route/model/route.model";
import { FormattedAltitude } from "~/shared/ui/Display/FormattedAltitude";

export type WindRow = {
  altitude: number;
  direction: number;
  speed: number;
  oat: number | null;
  isPlanned: boolean;
};

function plannedRow(fix: PlannedRouteFix): WindRow[] {
  const { direction, speed } = fix.wind;

  if (direction === null || speed === null) {
    return [];
  }

  return [{ altitude: fix.altitude, direction, speed, oat: fix.oat, isPlanned: true }];
}

export function windRows(fix: PlannedRouteFix): WindRow[] {
  const levels = fix.wind.levels.map((level) => ({ ...level, isPlanned: level.altitude === fix.altitude }));
  const planned = levels.some((level) => level.isPlanned) ? [] : plannedRow(fix);

  return [...levels, ...planned].sort((a, b) => b.altitude - a.altitude);
}

type Props = {
  rows: WindRow[];
};

export function WindLevels({ rows }: Props) {
  return (
    <table className="-mx-1.5 w-[calc(100%+0.75rem)]">
      <thead className="sr-only">
        <tr>
          <th scope="col">Level</th>
          <th scope="col">Wind</th>
          <th scope="col">Temperature</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.altitude} className={twMerge(row.isPlanned && "bg-indigo-50 dark:bg-indigo-500/10")}>
            <th
              scope="row"
              className={twMerge(
                "rounded-s py-px ps-1.5 text-left font-mono text-xs font-normal tabular-nums text-gray-500 dark:text-gray-400",
                row.isPlanned && "font-medium text-indigo-700 dark:text-indigo-300",
              )}
            >
              <FormattedAltitude feet={row.altitude} />
              {row.isPlanned && <span className="ms-1.5 inline-block font-sans font-normal">plan</span>}
            </th>
            <td className={twMerge(FIXED_FIGURE, "py-px text-right")}>{formatWind(row.direction, row.speed)}</td>
            <td className={twMerge(FIXED_FIGURE, "w-[9ch] rounded-e py-px pe-1.5 text-right")}>
              {formatCelsius(row.oat)}
              {row.oat !== null && <span className={FIXED_SUFFIX}>°C</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
