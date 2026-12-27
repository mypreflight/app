import { useState } from "react";
import { LuArrowUp, LuChevronRight } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { ZuluTime } from "~/features/flight/components/Dashboard/Tracking/Card/ZuluTime";
import { BelowMinimumIcon } from "~/features/route/components/FuelReport/BelowMinimumIcon";
import { FixFuelReportModal } from "~/features/route/components/FuelReport/FixFuelReportModal";
import { useRouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import { timeOverFix } from "~/features/route/model/calculation/routeTiming.calculation";
import { fixName } from "~/features/route/model/mapper/fixName.mapper";
import { fuelReportTone } from "~/features/route/model/mapper/fuelReportStanding.mapper";
import {
  formatElapsed,
  formatSignedTonnesFromKilograms,
  formatTonnesFromKilograms,
} from "~/features/route/model/mapper/routeFigures.mapper";
import { canEditFixFuel } from "~/features/route/model/policy/fixFuel.policy";
import type { PlannedRouteFix, StepClimb } from "~/features/route/model/route.model";

const KEY = "pb-1.5 text-[0.6875rem] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400";
const CELL = "border-t border-gray-200/80 py-1.5 dark:border-gray-800";
const FIGURE = `${CELL} ps-2 text-end`;
const REPORT =
  "w-full cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-indigo-500 pointer-coarse:py-3 dark:border-gray-700 dark:bg-gray-900 dark:text-indigo-300 dark:hover:border-indigo-500/50";

type FuelCellProps = {
  fix: PlannedRouteFix;
  onUpdate: (() => void) | null;
};

function FuelCell({ fix, onUpdate }: FuelCellProps) {
  const reported = fix.fuelReport?.actualOnBoard ?? null;
  const planned = fix.fuel.plannedOnBoard;

  if (reported === null) {
    return <span className="text-gray-500 dark:text-gray-400">{formatTonnesFromKilograms(planned)}</span>;
  }

  const figures = (
    <>
      <BelowMinimumIcon fix={fix} />
      {formatTonnesFromKilograms(reported)}
      {planned !== null && (
        <span className={twMerge("ms-1 text-xs", fuelReportTone(fix))}>
          {formatSignedTonnesFromKilograms(reported - planned)}
        </span>
      )}
    </>
  );

  return onUpdate === null ? (
    <span className="text-gray-900 dark:text-white">{figures}</span>
  ) : (
    <button
      type="button"
      title={`Update the fuel at ${fixName(fix.ident)}`}
      onClick={onUpdate}
      className="cursor-pointer rounded-sm text-gray-900 underline decoration-gray-300 underline-offset-3 hover:decoration-current focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-white dark:decoration-gray-600"
    >
      {figures}
      <span className="sr-only">, update</span>
    </button>
  );
}

function levelAt(fix: PlannedRouteFix, stepClimbs: StepClimb[]): StepClimb | null {
  return stepClimbs.find(({ ident }) => ident === fix.ident) ?? null;
}

type Props = {
  fixes: PlannedRouteFix[];
  now: Date;
};

/** Fixes with the plan's time counted from takeoff, the level and the fuel, which the pilot reports from here. */
export function FixTable({ fixes, now }: Props) {
  const { briefing, takeoffTime, canReportFuel, reportFixFuel } = useRouteBriefingState();
  const [reporting, setReporting] = useState<PlannedRouteFix | null>(null);
  const stepClimbs = briefing?.fuelPlan?.stepClimbs ?? [];
  const timeOver = (fix: PlannedRouteFix) =>
    takeoffTime === null ? null : timeOverFix(takeoffTime, fix.elapsedSeconds);
  const isPassed = (fix: PlannedRouteFix) => (timeOver(fix) ?? now) < now;
  const ahead = takeoffTime === null ? null : (fixes.find((fix) => !isPassed(fix)) ?? null);
  const unreported = canReportFuel
    ? (fixes.find((fix) => fix.fuelReport === null && takeoffTime !== null && isPassed(fix)) ?? null)
    : null;

  return (
    <div className="flex flex-col gap-3">
      <table className="w-full whitespace-nowrap text-[0.8125rem]">
        <thead>
          <tr>
            <th scope="col" className={twMerge(KEY, "text-start")}>
              Fix
            </th>
            <th scope="col" className={twMerge(KEY, "ps-2 text-end")}>
              Time
            </th>
            <th scope="col" className={twMerge(KEY, "ps-2 text-end")}>
              FL
            </th>
            <th scope="col" className={twMerge(KEY, "ps-2 text-end")}>
              Fuel, t
            </th>
          </tr>
        </thead>
        <tbody>
          {fixes.map((fix) => {
            const at = timeOver(fix);
            const climb = levelAt(fix, stepClimbs);
            const isNext = fix.ordinal === ahead?.ordinal;

            return (
              <tr
                key={fix.ordinal}
                className={twMerge(
                  "font-mono tabular-nums text-gray-900 dark:text-white",
                  isPassed(fix) && "text-gray-500 dark:text-gray-400",
                )}
              >
                <th
                  scope="row"
                  className={twMerge(
                    CELL,
                    "text-start font-semibold",
                    isNext && "font-bold text-indigo-700 dark:text-indigo-300",
                  )}
                >
                  {isNext && (
                    <LuChevronRight
                      role="img"
                      aria-label="Next fix"
                      className="-ms-1 inline size-3.5 -translate-y-px"
                    />
                  )}
                  {fixName(fix.ident)}
                </th>
                <td className={twMerge(FIGURE, isNext && "font-bold")}>
                  {at === null ? `+${formatElapsed(fix.elapsedSeconds)}` : <ZuluTime at={at} />}
                </td>
                <td className={FIGURE}>
                  {climb !== null && (
                    <LuArrowUp role="img" aria-label="Step climb to" className="me-0.5 inline size-3 -translate-y-px" />
                  )}
                  {Math.round((climb?.altitude ?? fix.altitude) / 100)}
                </td>
                <td className={FIGURE}>
                  <FuelCell
                    fix={fix}
                    onUpdate={canReportFuel && canEditFixFuel(fix, unreported) ? () => setReporting(fix) : null}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {unreported !== null && (
        <button type="button" onClick={() => setReporting(unreported)} className={REPORT}>
          Report fuel at {fixName(unreported.ident)}
        </button>
      )}
      {reporting !== null && (
        <FixFuelReportModal
          fix={reporting}
          takeoffTime={takeoffTime}
          onReport={reportFixFuel}
          close={() => setReporting(null)}
        />
      )}
    </div>
  );
}
