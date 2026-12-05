import React from "react";
import { useFirName } from "~/features/airspace/hooks/useFirName";
import { FIX_GRID, FIXED_LABEL, FixFigure } from "~/features/route/components/Chart/FixFigure";
import { WindLevels, windRows } from "~/features/route/components/Chart/WindLevels";
import { FixFuelReport } from "~/features/route/components/FuelReport/FixFuelReport";
import {
  formatBearing,
  formatCelsius,
  formatFuelFlow,
  formatTonnesFromKilograms,
} from "~/features/route/model/mapper/routeFigures.mapper";
import type { ReportFixFuel } from "~/features/route/model/route.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import type { FixInsight } from "~/features/route/model/routeInsights.model";
import { FormattedAltitude } from "~/shared/ui/Display/FormattedAltitude";

type Props = {
  insight: FixInsight;
  columnCount: number;
  detailId: string;
  canReportFuel: boolean;
  takeoffTime: Date | null;
  onReportFuel: ReportFixFuel;
};

function halves<T>(items: T[]): T[][] {
  const middle = Math.ceil(items.length / 2);

  return [items.slice(0, middle), items.slice(middle)].filter((half) => half.length > 0);
}

export function FixDetail({ insight, columnCount, detailId, canReportFuel, takeoffTime, onReportFuel }: Props) {
  const { fix } = insight;
  const firName = useFirName(fix.fir);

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
            <FixFigure
              label="FIR"
              value={fix.fir ?? ABSENT}
              suffix={firName}
              valueClassName="whitespace-normal"
              className="col-span-2"
            />
          </dl>

          {fix.wind.levels.length > 0 && (
            <div className="mt-4 border-t border-gray-200 pt-3 dark:border-gray-800">
              <p className={FIXED_LABEL}>Wind and temperature by level</p>
              <div className="mt-1 grid grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] items-start gap-x-6">
                {halves(windRows(fix)).map((half) => (
                  <WindLevels key={half[0].altitude} rows={half} />
                ))}
              </div>
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}
