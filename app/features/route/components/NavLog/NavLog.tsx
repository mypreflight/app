import React, { type ReactNode, useEffect, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { BelowMinimumIcon } from "~/features/route/components/FuelReport/BelowMinimumIcon";
import { FixFuelReportModal } from "~/features/route/components/FuelReport/FixFuelReportModal";
import { FixDetail } from "~/features/route/components/NavLog/FixDetail";
import type { RouteEndpoints } from "~/features/route/lib/filedRoute";
import { fuelReportTone } from "~/features/route/lib/fuelReportStanding";
import { navLogFixNames } from "~/features/route/lib/navLogNames";
import {
  ABSENT,
  formatAltitude,
  formatDistance,
  formatElapsed,
  formatTonnesFromKilograms,
  formatWind,
} from "~/features/route/lib/routeFigures";
import { actualBurnKg, type FixInsight } from "~/features/route/lib/routeInsights";
import { stageName } from "~/features/route/lib/routeStages";
import { timeOverFix } from "~/features/route/lib/routeTiming";
import type { ReportFixFuel } from "~/features/route/model";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

type Joining = "burn" | "airway" | "distance" | "margin" | "wind";

export type NavLogSizing = "container" | "content";

const JOINS_ON_CONTAINER: Record<Joining, string> = {
  burn: "hidden @min-[408px]:table-cell",
  airway: "hidden @min-[474px]:table-cell",
  distance: "hidden @min-[544px]:table-cell",
  margin: "hidden @min-[610px]:table-cell",
  wind: "hidden @min-[684px]:table-cell",
};

const JOINS_ON_VIEWPORT: Record<Joining, string> = {
  burn: "hidden min-[444px]:table-cell",
  airway: "hidden min-[510px]:table-cell",
  distance: "hidden min-[580px]:table-cell",
  margin: "hidden min-[646px]:table-cell",
  wind: "hidden min-[720px]:table-cell",
};

type Column = {
  key: string;
  label: string;
  below?: string;
  unit?: string;
  title?: string;
  numeric: boolean;
  fill?: boolean;
  joins?: Joining;
};

const COLUMNS: Column[] = [
  { key: "fix", label: "Fix", numeric: false, fill: true },
  { key: "airway", label: "Awy", numeric: false, joins: "airway" },
  { key: "altitude", label: "Alt", numeric: true },
  { key: "time", label: "ETO", below: "ETE", numeric: true },
  { key: "distance", label: "Dist", unit: "nm", numeric: true, joins: "distance" },
  { key: "onBoard", label: "AFOB", below: "EFOB", unit: "t", numeric: true },
  { key: "burn", label: "ABRN", below: "PBRN", unit: "t", numeric: true, joins: "burn" },
  {
    key: "margin",
    label: "ΔFOB",
    unit: "t",
    title: "Fuel on board above the minimum",
    numeric: true,
    joins: "margin",
  },
  { key: "wind", label: "Wind", numeric: true, joins: "wind" },
];

const CELL = "whitespace-nowrap px-2 py-1.5 align-top leading-5";
const FIGURE = `${CELL} text-right font-mono tabular-nums`;
const MAIN_FIGURE = "block font-medium text-gray-900 dark:text-white";
const SECOND_FIGURE = "block text-xs leading-4 text-gray-500 dark:text-gray-400";
const ABSENT_FIGURE = "text-gray-400 dark:text-gray-500";

type Props = {
  insights: FixInsight[];
  endpoints: RouteEndpoints | null;
  expectedTakeoffTime: Date | null;
  loadedTakeoffFuelKg: number | null;
  selectedOrdinal: number | null;
  onSelect: (ordinal: number) => void;
  canReportFuel: boolean;
  takeoffTime: Date | null;
  onReportFuel: ReportFixFuel;
  headerClassName?: string;
  sizing?: NavLogSizing;
};

function joinClass(sizing: NavLogSizing, joining: Joining): string {
  return (sizing === "content" ? JOINS_ON_VIEWPORT : JOINS_ON_CONTAINER)[joining];
}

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

function timeOver(expectedTakeoffTime: Date | null, elapsedSeconds: number): ReactNode {
  return expectedTakeoffTime === null ? (
    ABSENT
  ) : (
    <FormattedIcaoTime date={timeOverFix(expectedTakeoffTime, elapsedSeconds)} />
  );
}

function StepClimbMark({ toFeet }: { toFeet: number }) {
  const target = formatAltitude(toFeet);

  return (
    <span className="ms-1.5 inline-block font-mono text-xs font-bold text-gray-500 dark:text-gray-400">
      <span aria-hidden={true} title={`Step climb to ${target}`}>
        (S/C)
      </span>
      <span className="sr-only">Step climb to {target}</span>
    </span>
  );
}

function ColumnHeader({ column, sizing }: { column: Column; sizing: NavLogSizing }) {
  return (
    <th
      scope="col"
      title={column.title}
      className={twMerge(
        "whitespace-nowrap bg-gray-50 px-2 py-1.5 align-top text-xs font-bold uppercase leading-5 tracking-wider text-gray-500 shadow-[inset_0_-1px_0_0_var(--color-gray-200)] dark:bg-gray-800 dark:text-gray-400 dark:shadow-[inset_0_-1px_0_0_var(--color-gray-700)]",
        column.numeric ? "text-right" : "text-left",
        column.fill && sizing === "container" && "w-full",
        column.joins && joinClass(sizing, column.joins),
      )}
    >
      <span className="block">
        {column.label}
        {column.unit && (
          <>
            {" "}
            <span className="font-medium normal-case tracking-normal text-gray-400 dark:text-gray-500">
              {column.unit}
            </span>
          </>
        )}
      </span>
      {column.below && (
        <span className="block font-medium leading-4 text-gray-400 dark:text-gray-500">{column.below}</span>
      )}
    </th>
  );
}

type ActualFuelFieldProps = {
  fix: FixInsight["fix"];
  name: string;
  canReport: boolean;
  onOpen: () => void;
};

function ActualFuelField({ fix, name, canReport, onOpen }: ActualFuelFieldProps) {
  const actualOnBoard = fix.fuelReport?.actualOnBoard ?? null;
  const figure = (
    <>
      <BelowMinimumIcon fix={fix} />
      {formatTonnesFromKilograms(actualOnBoard)}
    </>
  );

  if (!canReport) {
    return figure;
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="-mx-1.5 -my-[3px] block w-[calc(100%+0.75rem)] cursor-text rounded-md border border-transparent px-1.5 py-0.5 text-right transition-colors hover:border-gray-300 hover:bg-white focus:outline-none focus-visible:border-indigo-500 focus-visible:ring-1 focus-visible:ring-indigo-500 dark:hover:border-gray-600 dark:hover:bg-gray-700"
    >
      <span className="sr-only">
        {actualOnBoard === null ? "Report" : "Update"} actual fuel at {name}:{" "}
      </span>
      {figure}
    </button>
  );
}

function TwoFigures({ main, second, mainClassName }: { main: ReactNode; second: ReactNode; mainClassName?: string }) {
  return (
    <>
      <span className={twMerge(MAIN_FIGURE, mainClassName)}>{main}</span>
      <span className={SECOND_FIGURE}>{second}</span>
    </>
  );
}

export function NavLog({
  insights,
  endpoints,
  expectedTakeoffTime,
  loadedTakeoffFuelKg,
  selectedOrdinal,
  onSelect,
  canReportFuel,
  takeoffTime,
  onReportFuel,
  headerClassName,
  sizing = "container",
}: Props) {
  const names = navLogFixNames(insights, endpoints);
  const [expandedOrdinal, setExpandedOrdinal] = useState<number | null>(null);
  const [reportingOrdinal, setReportingOrdinal] = useState<number | null>(null);
  const reportingFix = insights.find(({ fix }) => fix.ordinal === reportingOrdinal)?.fix ?? null;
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
    <div className={sizing === "container" ? "@container" : undefined}>
      <table className="w-full border-collapse text-left text-sm text-gray-700 dark:text-gray-300">
        <caption className="sr-only">
          Planned route fixes in flown order, grouped by climb, cruise and descent, with altitude, time over and time en
          route, distance, actual and planned fuel on board, actual and planned burn, fuel above the minimum and
          forecast wind.
        </caption>
        <thead className={twMerge("sticky top-0 z-10", headerClassName)}>
          <tr>
            {COLUMNS.map((column) => (
              <ColumnHeader key={column.key} column={column} sizing={sizing} />
            ))}
          </tr>
        </thead>

        {stageRuns(insights).map((run, runIndex) => (
          <tbody key={`${run[0].fix.stage}-${run[0].fix.ordinal}`}>
            <tr>
              <th
                scope="rowgroup"
                colSpan={COLUMNS.length}
                className={twMerge(
                  "border-b border-gray-200 bg-gray-50/70 px-2 py-1 text-left align-middle text-xs font-bold uppercase leading-5 tracking-wider text-gray-600 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-300",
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
              const actualOnBoard = fix.fuelReport?.actualOnBoard ?? null;
              const actualBurn = actualBurnKg(fix, loadedTakeoffFuelKg);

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
                    <td
                      className={twMerge(
                        CELL,
                        "whitespace-normal",
                        isSelected && "shadow-[inset_3px_0_0_0_var(--color-indigo-500)]",
                      )}
                    >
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
                    <td
                      className={twMerge(
                        CELL,
                        "font-mono text-gray-500 dark:text-gray-400",
                        joinClass(sizing, "airway"),
                      )}
                    >
                      {fix.viaAirway ?? ABSENT}
                    </td>
                    <td className={FIGURE}>{formatAltitude(fix.altitude)}</td>
                    <td className={FIGURE}>
                      <TwoFigures
                        main={timeOver(expectedTakeoffTime, fix.elapsedSeconds)}
                        second={formatElapsed(fix.elapsedSeconds)}
                      />
                    </td>
                    <td className={twMerge(FIGURE, "text-gray-500 dark:text-gray-400", joinClass(sizing, "distance"))}>
                      {formatDistance(insight.cumulativeDistanceNm)}
                    </td>
                    <td className={FIGURE}>
                      <TwoFigures
                        main={
                          <ActualFuelField
                            fix={fix}
                            name={names.get(fix.ordinal) ?? fix.ident}
                            canReport={canReportFuel}
                            onOpen={() => setReportingOrdinal(fix.ordinal)}
                          />
                        }
                        second={formatTonnesFromKilograms(fix.fuel.plannedOnBoard)}
                        mainClassName={actualOnBoard === null ? ABSENT_FIGURE : fuelReportTone(fix)}
                      />
                    </td>
                    <td className={twMerge(FIGURE, joinClass(sizing, "burn"))}>
                      <TwoFigures
                        main={formatTonnesFromKilograms(actualBurn)}
                        second={formatTonnesFromKilograms(fix.fuel.used)}
                        mainClassName={actualBurn === null ? ABSENT_FIGURE : undefined}
                      />
                    </td>
                    <td className={twMerge(FIGURE, "text-gray-500 dark:text-gray-400", joinClass(sizing, "margin"))}>
                      {formatTonnesFromKilograms(insight.fuelMarginKg)}
                    </td>
                    <td className={twMerge(FIGURE, "text-gray-500 dark:text-gray-400", joinClass(sizing, "wind"))}>
                      {formatWind(fix.wind.direction, fix.wind.speed)}
                    </td>
                  </tr>

                  {isExpanded && (
                    <FixDetail
                      insight={insight}
                      columnCount={COLUMNS.length}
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

      {reportingFix !== null && (
        <FixFuelReportModal
          fix={reportingFix}
          takeoffTime={takeoffTime}
          onReport={onReportFuel}
          close={() => setReportingOrdinal(null)}
        />
      )}
    </div>
  );
}
