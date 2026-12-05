import React, { useEffect, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { BelowMinimumIcon } from "~/features/route/components/FuelReport/BelowMinimumIcon";
import { FixDetail } from "~/features/route/components/NavLog/FixDetail";
import type { RouteEndpoints } from "~/features/route/lib/filedRoute";
import { airportFixName, fixName } from "~/features/route/lib/fixName";
import { fuelReportTone } from "~/features/route/lib/fuelReportStanding";
import {
  ABSENT,
  formatAltitude,
  formatDistance,
  formatElapsed,
  formatTonnesFromKilograms,
  formatWind,
} from "~/features/route/lib/routeFigures";
import type { FixInsight } from "~/features/route/lib/routeInsights";
import { stageName } from "~/features/route/lib/routeStages";
import type { ReportFixFuel } from "~/features/route/model";

const FROM_MEDIUM = "hidden @md:table-cell";
const FROM_LARGE = "hidden @lg:table-cell";
const FROM_EXTRA_LARGE = "hidden @xl:table-cell";
const FROM_WIDE = "hidden @2xl:table-cell";

type Column = {
  key: string;
  label: string;
  unit?: string;
  numeric: boolean;
  visibility?: string;
};

const ACTUAL_FUEL_COLUMN: Column = {
  key: "actualOnBoard",
  label: "Actual",
  unit: "t",
  numeric: true,
  visibility: FROM_LARGE,
};

const COLUMNS: Column[] = [
  { key: "fix", label: "Fix", numeric: false },
  { key: "airway", label: "Awy", numeric: false, visibility: FROM_MEDIUM },
  { key: "altitude", label: "Alt", numeric: true },
  { key: "elapsed", label: "ETE", numeric: true },
  { key: "distance", label: "Dist", unit: "nm", numeric: true, visibility: FROM_LARGE },
  { key: "onBoard", label: "FOB", unit: "t", numeric: true },
  { key: "margin", label: "Margin", unit: "t", numeric: true, visibility: FROM_WIDE },
  { key: "wind", label: "Wind", numeric: true, visibility: FROM_EXTRA_LARGE },
];

const CELL = "whitespace-nowrap px-3 py-2 align-middle";
const FIGURE = `${CELL} text-right font-mono tabular-nums`;
const QUIET_FIGURE = `${FIGURE} text-gray-500 dark:text-gray-400`;
const PLANNED_FUEL = `${FIGURE} font-medium text-gray-900 dark:text-white`;

type Props = {
  insights: FixInsight[];
  endpoints: RouteEndpoints | null;
  selectedOrdinal: number | null;
  onSelect: (ordinal: number) => void;
  canReportFuel: boolean;
  takeoffTime: Date | null;
  onReportFuel: ReportFixFuel;
  headerClassName?: string;
};

function stageRuns(insights: FixInsight[]): FixInsight[][] {
  return insights.reduce<FixInsight[][]>((runs, insight) => {
    const current = runs.at(-1);

    if (current === undefined || current[0].fix.stage !== insight.fix.stage) {
      runs.push([insight]);
      return runs;
    }

    current.push(insight);
    return runs;
  }, []);
}

function columnsFor(showsActualFuel: boolean): Column[] {
  if (!showsActualFuel) {
    return COLUMNS;
  }

  const afterPlannedFuel = COLUMNS.findIndex((column) => column.key === "onBoard") + 1;

  return [...COLUMNS.slice(0, afterPlannedFuel), ACTUAL_FUEL_COLUMN, ...COLUMNS.slice(afterPlannedFuel)];
}

function namesFor(insights: FixInsight[], endpoints: RouteEndpoints | null): Map<number, string> {
  const names = new Map(insights.map(({ fix }) => [fix.ordinal, fixName(fix.ident)]));
  const first = insights.at(0)?.fix;
  const last = insights.at(-1)?.fix;

  if (endpoints === null) {
    return names;
  }

  if (first !== undefined && first.ident === endpoints.departure.icao) {
    names.set(first.ordinal, airportFixName(first.ident, endpoints.departure.runway));
  }

  if (last !== undefined && last !== first && last.ident === endpoints.destination.icao) {
    names.set(last.ordinal, airportFixName(last.ident, endpoints.destination.runway));
  }

  return names;
}

function StepClimbMark({ toFeet }: { toFeet: number }) {
  const target = formatAltitude(toFeet);

  return (
    <span className="ms-1.5 font-mono text-xs font-bold text-gray-500 dark:text-gray-400">
      <span aria-hidden={true} title={`Step climb to ${target}`}>
        (S/C)
      </span>
      <span className="sr-only">Step climb to {target}</span>
    </span>
  );
}

function ColumnHeader({ column }: { column: Column }) {
  return (
    <th
      scope="col"
      className={twMerge(
        "whitespace-nowrap bg-gray-50 px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-gray-500 shadow-[inset_0_-1px_0_0_var(--color-gray-200)] dark:bg-gray-800 dark:text-gray-400 dark:shadow-[inset_0_-1px_0_0_var(--color-gray-700)]",
        column.numeric ? "text-right" : "text-left",
        column.visibility,
      )}
    >
      {column.label}
      {column.unit && (
        <>
          {" "}
          <span className="font-medium normal-case tracking-normal text-gray-400 dark:text-gray-500">
            {column.unit}
          </span>
        </>
      )}
    </th>
  );
}

export function NavLog({
  insights,
  endpoints,
  selectedOrdinal,
  onSelect,
  canReportFuel,
  takeoffTime,
  onReportFuel,
  headerClassName,
}: Props) {
  const showsActualFuel = canReportFuel || insights.some(({ fix }) => fix.fuelReport !== null);
  const columns = columnsFor(showsActualFuel);
  const names = namesFor(insights, endpoints);
  const [expandedOrdinal, setExpandedOrdinal] = useState<number | null>(null);
  const rowRefs = useRef(new Map<number, HTMLTableRowElement>());
  const lastScrolledTo = useRef<number | null>(null);
  const hasMounted = useRef(false);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      lastScrolledTo.current = selectedOrdinal;
      return;
    }

    if (selectedOrdinal === null || lastScrolledTo.current === selectedOrdinal) {
      return;
    }

    lastScrolledTo.current = selectedOrdinal;
    rowRefs.current.get(selectedOrdinal)?.scrollIntoView({ block: "nearest" });
  }, [selectedOrdinal]);

  return (
    <div className="@container">
      <table
        className={twMerge(
          "w-full border-collapse text-left text-sm text-gray-700 dark:text-gray-300",
          showsActualFuel && "[&_td]:px-2.5 [&_th]:px-2.5",
        )}
      >
        <caption className="sr-only">
          Planned route fixes in flown order, grouped by climb, cruise and descent, with altitude, elapsed time,
          distance, fuel on board and forecast wind.
        </caption>
        <thead className={twMerge("sticky top-0 z-10", headerClassName)}>
          <tr>
            {columns.map((column) => (
              <ColumnHeader key={column.key} column={column} />
            ))}
          </tr>
        </thead>

        {stageRuns(insights).map((run, runIndex) => (
          <tbody key={`${run[0].fix.stage}-${run[0].fix.ordinal}`}>
            <tr>
              <th
                scope="rowgroup"
                colSpan={columns.length}
                className={twMerge(
                  "border-b border-gray-200 bg-gray-50/70 px-3 py-1.5 text-left align-middle text-xs font-bold uppercase leading-5 tracking-wider text-gray-600 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-300",
                  runIndex > 0 && "border-t",
                )}
              >
                {stageName(run[0].fix.stage)}
              </th>
            </tr>

            {run.map((insight) => {
              const { fix } = insight;
              const isSelected = selectedOrdinal === fix.ordinal;
              const isExpanded = expandedOrdinal === fix.ordinal;
              const detailId = `nav-log-fix-${fix.ordinal}`;

              return (
                <React.Fragment key={fix.ordinal}>
                  <tr
                    ref={(element) => {
                      if (element) {
                        rowRefs.current.set(fix.ordinal, element);
                      } else {
                        rowRefs.current.delete(fix.ordinal);
                      }
                    }}
                    onMouseEnter={() => onSelect(fix.ordinal)}
                    className={twMerge(
                      "cursor-pointer border-b border-gray-100 transition-colors last:border-b-0 dark:border-gray-800",
                      isSelected ? "bg-indigo-50 dark:bg-indigo-500/10" : "hover:bg-gray-50 dark:hover:bg-gray-800/60",
                    )}
                  >
                    <td className={twMerge(CELL, isSelected && "shadow-[inset_3px_0_0_0_var(--color-indigo-500)]")}>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={detailId}
                        onFocus={() => onSelect(fix.ordinal)}
                        onClick={() => setExpandedOrdinal(isExpanded ? null : fix.ordinal)}
                        className={twMerge(
                          "rounded font-mono font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                          isSelected ? "text-indigo-600 dark:text-indigo-400" : "text-gray-900 dark:text-white",
                        )}
                      >
                        {names.get(fix.ordinal)}
                      </button>
                      {insight.stepClimbToFeet !== null && <StepClimbMark toFeet={insight.stepClimbToFeet} />}
                    </td>
                    <td className={twMerge(CELL, "font-mono text-gray-500 dark:text-gray-400", FROM_MEDIUM)}>
                      {fix.viaAirway ?? ABSENT}
                    </td>
                    <td className={FIGURE}>{formatAltitude(fix.altitude)}</td>
                    <td className={FIGURE}>{formatElapsed(fix.elapsedSeconds)}</td>
                    <td className={twMerge(QUIET_FIGURE, FROM_LARGE)}>
                      {formatDistance(insight.cumulativeDistanceNm)}
                    </td>
                    <td className={PLANNED_FUEL}>{formatTonnesFromKilograms(fix.fuel.plannedOnBoard)}</td>
                    {showsActualFuel && (
                      <td className={twMerge(PLANNED_FUEL, FROM_LARGE, fuelReportTone(fix))}>
                        <BelowMinimumIcon fix={fix} />
                        {formatTonnesFromKilograms(fix.fuelReport?.actualOnBoard ?? null)}
                      </td>
                    )}
                    <td className={twMerge(QUIET_FIGURE, FROM_WIDE)}>
                      {formatTonnesFromKilograms(insight.fuelMarginKg)}
                    </td>
                    <td className={twMerge(QUIET_FIGURE, FROM_EXTRA_LARGE)}>
                      {formatWind(fix.wind.direction, fix.wind.speed)}
                    </td>
                  </tr>

                  {isExpanded && (
                    <FixDetail
                      insight={insight}
                      columnCount={columns.length}
                      detailId={detailId}
                      canReportFuel={canReportFuel}
                      takeoffTime={takeoffTime}
                      onReportFuel={onReportFuel}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}
