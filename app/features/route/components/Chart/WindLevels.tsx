import React from "react";
import { twMerge } from "tailwind-merge";
import { FIXED_FIGURE, FIXED_SUFFIX } from "~/features/route/components/Chart/FixFigure";
import { formatCelsius, formatWind } from "~/features/route/lib/routeFigures";
import type { PlannedRouteWindLevel } from "~/features/route/model";
import { FormattedAltitude } from "~/shared/ui/Display/FormattedAltitude";

export function highestFirst(levels: PlannedRouteWindLevel[]): PlannedRouteWindLevel[] {
  return [...levels].sort((a, b) => b.altitude - a.altitude);
}

export function WindLevels({ levels }: { levels: PlannedRouteWindLevel[] }) {
  return (
    <table className="w-full">
      <thead className="sr-only">
        <tr>
          <th scope="col">Level</th>
          <th scope="col">Wind</th>
          <th scope="col">Temperature</th>
        </tr>
      </thead>
      <tbody>
        {highestFirst(levels).map((level) => (
          <tr key={level.altitude}>
            <th
              scope="row"
              className="py-px text-left font-mono text-xs font-normal tabular-nums text-gray-500 dark:text-gray-400"
            >
              <FormattedAltitude feet={level.altitude} />
            </th>
            <td className={twMerge(FIXED_FIGURE, "py-px text-right")}>{formatWind(level.direction, level.speed)}</td>
            <td className={twMerge(FIXED_FIGURE, "w-[9ch] py-px text-right")}>
              {formatCelsius(level.oat)}
              {level.oat !== null && <span className={FIXED_SUFFIX}>°C</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
