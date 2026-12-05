import React, { useId } from "react";
import { twMerge } from "tailwind-merge";
import { ABSENT, formatElapsed, formatTonnesFromKilograms } from "~/features/route/lib/routeFigures";
import type { FuelMarginSummary } from "~/features/route/lib/routeInsights";
import { elapsedFrom } from "~/features/route/lib/routeTiming";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

type Props = {
  margin: FuelMarginSummary;
  names: Map<number, string>;
  expectedTakeoffTime: Date | null;
  onSelect: (ordinal: number) => void;
};

const MINIMUM_FILL = "bg-gray-500";
const MARGIN_FILL = "bg-indigo-600 dark:bg-indigo-500";

type PartProps = {
  swatch?: string;
  label: string;
  kilograms: number;
  className?: string;
};

function Part({ swatch, label, kilograms, className }: PartProps) {
  return (
    <div className={twMerge("flex items-center gap-1.5", className)}>
      {swatch && <span aria-hidden={true} className={`size-2 rounded-full ${swatch}`} />}
      <dt className="font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="font-mono font-medium tabular-nums text-gray-900 dark:text-white">
        {formatTonnesFromKilograms(kilograms)} t
      </dd>
    </div>
  );
}

export function FuelMarginNote({ margin, names, expectedTakeoffTime, onSelect }: Props) {
  const headingId = useId();
  const { fix, fuelMarginKg } = margin.isConstant ? margin.landing : margin.tightest;
  const plannedKg = fix.fuel.plannedOnBoard;

  if (fuelMarginKg === null || plannedKg === null) {
    return null;
  }

  const minimumKg = plannedKg - fuelMarginKg;
  const timeOver =
    expectedTakeoffTime === null ? (
      ABSENT
    ) : (
      <FormattedIcaoTime date={elapsedFrom(expectedTakeoffTime, fix.elapsedSeconds)} />
    );

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div>
          <p id={headingId} className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            {margin.isConstant ? "ΔFOB, the same at every fix" : "Tightest ΔFOB"}
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
            {formatTonnesFromKilograms(fuelMarginKg)}{" "}
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">t</span>
          </p>
        </div>
        <div className="text-sm text-gray-600 sm:text-right dark:text-gray-300">
          <p>
            {margin.isConstant ? "Shown at " : "At "}
            <button
              type="button"
              onClick={() => onSelect(fix.ordinal)}
              className="rounded font-mono font-bold text-indigo-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-400"
            >
              {names.get(fix.ordinal)}
            </button>
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            <span className="font-mono tabular-nums">{timeOver}</span> ·{" "}
            <span className="font-mono tabular-nums">{formatElapsed(fix.elapsedSeconds)}</span> after takeoff
          </p>
        </div>
      </div>

      <div aria-hidden={true} className="flex h-2 gap-0.5">
        {minimumKg > 0 && <span className={`rounded-full ${MINIMUM_FILL}`} style={{ flexGrow: minimumKg }} />}
        {fuelMarginKg > 0 && <span className={`rounded-full ${MARGIN_FILL}`} style={{ flexGrow: fuelMarginKg }} />}
      </div>

      <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <Part swatch={MINIMUM_FILL} label="MFOB" kilograms={minimumKg} />
        <Part swatch={MARGIN_FILL} label="ΔFOB" kilograms={fuelMarginKg} />
        <Part label="EFOB" kilograms={plannedKg} className="ms-auto" />
      </dl>
    </section>
  );
}
