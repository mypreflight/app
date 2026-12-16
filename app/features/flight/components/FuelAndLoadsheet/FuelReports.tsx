import React from "react";
import { twMerge } from "tailwind-merge";
import { Figure } from "~/features/flight/components/FuelAndLoadsheet/BuildUpLine";
import { Section } from "~/features/flight/components/FuelAndLoadsheet/FuelPlan";
import { BelowMinimumIcon } from "~/features/route/components/FuelReport/BelowMinimumIcon";
import { usePlannedRoute } from "~/features/route/hooks/useRouteBriefing";
import { fixName } from "~/features/route/model/mapper/fixName.mapper";
import { fuelReportTone } from "~/features/route/model/mapper/fuelReportStanding.mapper";
import { formatSignedTonnesFromKilograms } from "~/features/route/model/mapper/routeFigures.mapper";
import type { PlannedRouteFix, PlannedRouteFuelReport } from "~/features/route/model/route.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

const DIVIDER = "border-t border-gray-200 pt-3 dark:border-gray-800";
const COLUMN_HEADING = "pb-0.5 align-bottom text-xs font-normal text-gray-500 dark:text-gray-400";

type ListProps = {
  fixes: PlannedRouteFix[];
};

export function FuelReportList({ fixes }: ListProps) {
  const reports = fixes.flatMap((fix) => (fix.fuelReport === null ? [] : [{ fix, report: fix.fuelReport }]));

  if (reports.length === 0) {
    return null;
  }

  return (
    <div className={DIVIDER}>
      <Section title="Fuel reports">
        <table className="w-full table-fixed" aria-label="Fuel reports">
          <thead>
            <tr>
              <th scope="col" className={twMerge(COLUMN_HEADING, "text-left")}>
                Fix
              </th>
              <th scope="col" className={twMerge(COLUMN_HEADING, "w-18 text-right")}>
                Report time
              </th>
              <th scope="col" className={twMerge(COLUMN_HEADING, "w-20 text-right")}>
                AFOB
              </th>
              <th scope="col" className={twMerge(COLUMN_HEADING, "w-15 text-right")}>
                ΔEFOB
              </th>
            </tr>
          </thead>
          <tbody>
            {reports.map(({ fix, report }) => (
              <FuelReportRow key={fix.ordinal} fix={fix} report={report} />
            ))}
          </tbody>
        </table>
      </Section>
    </div>
  );
}

type FuelReportRowProps = {
  fix: PlannedRouteFix;
  report: PlannedRouteFuelReport;
};

function FuelReportRow({ fix, report }: FuelReportRowProps) {
  const { actualOnBoard } = report;
  const plannedOnBoard = fix.fuel.plannedOnBoard;
  const tone = fuelReportTone(fix);

  return (
    <tr>
      <th scope="row" className="py-0.5 text-left text-xs font-normal text-gray-500 dark:text-gray-400">
        <span className="font-mono">{fixName(fix.ident)}</span>
      </th>
      <td className="py-0.5 text-right text-sm leading-5 tabular-nums text-gray-700 dark:text-gray-300">
        <FormattedIcaoTime date={new Date(report.reportedAt)} />
      </td>
      <td className="py-0.5 text-right leading-5">
        <span className={tone}>
          <BelowMinimumIcon fix={fix} />
        </span>
        <Figure tight value={actualOnBoard / 1000} className={tone} />
      </td>
      <td className="py-0.5 text-right leading-5">
        {plannedOnBoard === null ? (
          <span className="font-mono text-sm text-gray-500 dark:text-gray-400">{ABSENT}</span>
        ) : (
          <Figure
            tight
            value={actualOnBoard - plannedOnBoard}
            format={formatSignedTonnesFromKilograms}
            className={tone}
          />
        )}
      </td>
    </tr>
  );
}

export function FuelReports() {
  const plannedRoute = usePlannedRoute();

  if (plannedRoute === null) {
    return null;
  }

  if (plannedRoute.error !== null) {
    return (
      <p className={twMerge(DIVIDER, "text-xs text-gray-500 dark:text-gray-400")}>
        Fuel reports could not be loaded. Reload the page to try again.
      </p>
    );
  }

  return <FuelReportList fixes={plannedRoute.insights.map(({ fix }) => fix)} />;
}
