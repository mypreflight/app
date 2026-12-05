import React from "react";
import { FIX_GRID, FIXED_LABEL, FIXED_SUFFIX, FixFigure } from "~/features/route/components/Chart/FixFigure";
import { FixFuelReport } from "~/features/route/components/FuelReport/FixFuelReport";
import {
  ABSENT,
  formatBearing,
  formatCelsius,
  formatFuelFlow,
  formatTonnesFromKilograms,
  formatWind,
} from "~/features/route/lib/routeFigures";
import type { FixInsight } from "~/features/route/lib/routeInsights";
import type { ReportFixFuel } from "~/features/route/model";
import { FormattedAltitude } from "~/shared/ui/Display/FormattedAltitude";

type Props = {
  insight: FixInsight;
  columnCount: number;
  detailId: string;
  canReportFuel: boolean;
  takeoffTime: Date | null;
  onReportFuel: ReportFixFuel;
};

export function FixDetail({ insight, columnCount, detailId, canReportFuel, takeoffTime, onReportFuel }: Props) {
  const { fix } = insight;

  return (
    <tr id={detailId} className="bg-gray-50 dark:bg-gray-900/60">
      <td colSpan={columnCount} className="px-3 py-3">
        <div className="[contain:inline-size]">
          {(canReportFuel || fix.fuelReport !== null) && (
            <div className="mb-3 border-b border-gray-200 pb-3 dark:border-gray-800">
              <FixFuelReport fix={fix} canReport={canReportFuel} takeoffTime={takeoffTime} onReport={onReportFuel} />
            </div>
          )}

          <dl className={FIX_GRID}>
            <FixFigure label="Leg burn" value={formatTonnesFromKilograms(fix.fuel.leg)} suffix="t" />
            <FixFigure label="MFOB" value={formatTonnesFromKilograms(fix.fuel.minimumOnBoard)} suffix="t" />
            <FixFigure label="Fuel flow" value={formatFuelFlow(fix.fuel.flow)} suffix="kg/h" />
            <FixFigure label="Track true" value={formatBearing(fix.trackTrue)} />
            <FixFigure
              label="Tropopause"
              value={fix.tropopause === null ? ABSENT : <FormattedAltitude feet={fix.tropopause} />}
            />
            <FixFigure
              label="MORA"
              value={fix.mora === null ? ABSENT : <FormattedAltitude feet={fix.mora} scale="feet" />}
            />
            <FixFigure label="ISA dev" value={formatCelsius(fix.isaDeviation)} suffix="°C" />
            <FixFigure label="Track mag" value={formatBearing(fix.trackMag)} />
            <FixFigure label="FIR" value={fix.fir ?? ABSENT} />
          </dl>

          {fix.wind.levels.length > 0 && (
            <div className="mt-4 border-t border-gray-200 pt-3 dark:border-gray-800">
              <p className={FIXED_LABEL}>Wind and temperature by level</p>
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1.5">
                {fix.wind.levels.map((level) => (
                  <div key={level.altitude} className="flex items-baseline gap-2 font-mono text-sm tabular-nums">
                    <span className="text-gray-500 dark:text-gray-400">
                      <FormattedAltitude feet={level.altitude} />
                    </span>
                    <span className="font-medium text-gray-800 dark:text-gray-100">
                      {formatWind(level.direction, level.speed)}
                    </span>
                    <span className="text-gray-500 dark:text-gray-400">
                      {formatCelsius(level.oat)}
                      {level.oat !== null && <span className={FIXED_SUFFIX}>°C</span>}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}
