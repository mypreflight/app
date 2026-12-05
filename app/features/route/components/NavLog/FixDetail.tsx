import React, { type ReactNode } from "react";
import { FixFuelReport } from "~/features/route/components/FuelReport/FixFuelReport";
import {
  ABSENT,
  formatBearing,
  formatCelsius,
  formatDistance,
  formatFuelFlow,
  formatTonnesFromKilograms,
  formatWind,
} from "~/features/route/lib/routeFigures";
import type { FixInsight } from "~/features/route/lib/routeInsights";
import { stageName } from "~/features/route/lib/routeStages";
import type { ReportFixFuel } from "~/features/route/model";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";
import { FormattedAltitude } from "~/shared/ui/Display/FormattedAltitude";

type Props = {
  insight: FixInsight;
  columnCount: number;
  detailId: string;
  canReportFuel: boolean;
  takeoffTime: Date | null;
  onReportFuel: ReportFixFuel;
};

function DetailField({ label, value, unit }: { label: string; value: ReactNode; unit?: string }) {
  return (
    <div>
      <FieldLabel>{unit ? `${label} (${unit})` : label}</FieldLabel>
      <div className="mt-0.5 font-mono text-sm font-medium tabular-nums text-gray-800 dark:text-gray-100">{value}</div>
    </div>
  );
}

export function FixDetail({ insight, columnCount, detailId, canReportFuel, takeoffTime, onReportFuel }: Props) {
  const { fix } = insight;

  return (
    <tr id={detailId} className="bg-gray-50 dark:bg-gray-900/60">
      <td colSpan={columnCount} className="px-3 py-3">
        <div className="[contain:inline-size]">
          {(canReportFuel || fix.fuelReport !== null) && (
            <div className="mb-3 max-w-sm border-b border-gray-200 pb-3 dark:border-gray-800">
              <FixFuelReport fix={fix} canReport={canReportFuel} takeoffTime={takeoffTime} onReport={onReportFuel} />
            </div>
          )}

          <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-6 gap-y-3">
            <DetailField label="Leg distance" value={formatDistance(fix.distanceNm)} unit="nm" />
            <DetailField label="Leg burn" value={formatTonnesFromKilograms(fix.fuel.leg)} unit="t" />
            <DetailField label="Burn to here" value={formatTonnesFromKilograms(fix.fuel.used)} unit="t" />
            <DetailField label="Min on board" value={formatTonnesFromKilograms(fix.fuel.minimumOnBoard)} unit="t" />
            <DetailField label="Fuel flow" value={formatFuelFlow(fix.fuel.flow)} unit="kg/h" />
            <DetailField label="Track true" value={formatBearing(fix.trackTrue)} />
            <DetailField label="Track mag" value={formatBearing(fix.trackMag)} />
            <DetailField label="ISA deviation" value={formatCelsius(fix.isaDeviation)} unit="°C" />
            <DetailField
              label="Tropopause"
              value={fix.tropopause === null ? ABSENT : <FormattedAltitude feet={fix.tropopause} scale="feet" />}
            />
            <DetailField
              label="MORA"
              value={fix.mora === null ? ABSENT : <FormattedAltitude feet={fix.mora} scale="feet" />}
            />
            <DetailField label="FIR" value={fix.fir ?? ABSENT} />
            <DetailField label="Stage" value={stageName(fix.stage)} />
          </div>

          {fix.wind.levels.length > 0 && (
            <div className="mt-4 border-t border-gray-200 pt-3 dark:border-gray-800">
              <FieldLabel>Wind and temperature by level</FieldLabel>
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1.5">
                {fix.wind.levels.map((level) => (
                  <div key={level.altitude} className="flex items-baseline gap-2 font-mono text-sm tabular-nums">
                    <span className="text-gray-500 dark:text-gray-400">
                      <FormattedAltitude feet={level.altitude} />
                    </span>
                    <span className="font-medium text-gray-800 dark:text-gray-100">
                      {formatWind(level.direction, level.speed)}
                    </span>
                    <span className="text-gray-500 dark:text-gray-400">{formatCelsius(level.oat)} °C</span>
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
