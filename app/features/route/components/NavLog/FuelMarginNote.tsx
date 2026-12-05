import React, { useId } from "react";
import { twMerge } from "tailwind-merge";
import { ABSENT, formatElapsed, formatTonnesFromKilograms } from "~/features/route/lib/routeFigures";
import type { FuelMarginSummary } from "~/features/route/lib/routeInsights";
import { timeOverFix } from "~/features/route/lib/routeTiming";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

type Props = {
  margin: FuelMarginSummary;
  names: Map<number, string>;
  expectedTakeoffTime: Date | null;
  onSelect: (ordinal: number) => void;
};

function Term({ label, kilograms, isResult = false }: { label: string; kilograms: number; isResult?: boolean }) {
  return (
    <span className="flex flex-col">
      <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</span>
      <span
        className={twMerge(
          "font-mono text-lg font-medium leading-7 tabular-nums text-gray-900 dark:text-white",
          isResult && "text-2xl font-bold leading-8",
        )}
      >
        {formatTonnesFromKilograms(kilograms)}
        <span className="ms-1 text-sm font-normal text-gray-500 dark:text-gray-400">t</span>
      </span>
    </span>
  );
}

function Operator({ sign }: { sign: string }) {
  return <span className="pb-0.5 font-mono text-lg leading-7 text-gray-400 dark:text-gray-500">{sign}</span>;
}

export function FuelMarginNote({ margin, names, expectedTakeoffTime, onSelect }: Props) {
  const headingId = useId();
  const { fix, fuelMarginKg } = margin.isConstant ? margin.landing : margin.tightest;
  const plannedKg = fix.fuel.plannedOnBoard;

  if (fuelMarginKg === null || plannedKg === null) {
    return null;
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1.5">
      <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-gray-600 dark:text-gray-300">
        <span id={headingId} className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {margin.isConstant ? "ΔFOB, the same at every fix" : "Lowest ΔFOB"}
        </span>
        <span>
          {margin.isConstant ? "shown at " : "at "}
          <button
            type="button"
            onClick={() => onSelect(fix.ordinal)}
            className="rounded font-mono font-bold text-indigo-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-400"
          >
            {names.get(fix.ordinal)}
          </button>
          {" · "}
          <span className="tabular-nums">
            {expectedTakeoffTime === null ? (
              ABSENT
            ) : (
              <FormattedIcaoTime date={timeOverFix(expectedTakeoffTime, fix.elapsedSeconds)} />
            )}
          </span>
          {" · "}
          <span className="font-mono tabular-nums">{formatElapsed(fix.elapsedSeconds)}</span> after takeoff
        </span>
      </p>
      <p className="flex flex-wrap items-end gap-x-3 gap-y-1">
        <Term label="EFOB" kilograms={plannedKg} />
        <Operator sign="−" />
        <Term label="MFOB" kilograms={plannedKg - fuelMarginKg} />
        <Operator sign="=" />
        <Term label="ΔFOB" kilograms={fuelMarginKg} isResult={true} />
      </p>
    </section>
  );
}
