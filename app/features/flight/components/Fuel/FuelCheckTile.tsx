import React from "react";
import { twMerge } from "tailwind-merge";
import { TINTED_MUTED, TINTED_TILE } from "~/features/flight/components/Briefing/tintedCard";
import { FuelFigure } from "~/features/flight/components/Fuel/FuelFigures";
import { formatTons } from "~/features/flight/components/FuelAndLoadsheet/BuildUpLine";
import type { FuelCheck } from "~/features/route/model/calculation/routeFuel.calculation";
import { timeOverFix } from "~/features/route/model/calculation/routeTiming.calculation";
import { fixName } from "~/features/route/model/mapper/fixName.mapper";
import { fuelReportTone } from "~/features/route/model/mapper/fuelReportStanding.mapper";
import { formatSignedTonnesFromKilograms } from "~/features/route/model/mapper/routeFigures.mapper";
import type { PlannedRouteFix } from "~/features/route/model/route.model";
import { formatCompactDuration } from "~/shared/lib/time";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

const TONNE = 1000;
const STEADY_KG_PER_HOUR = 5;
const MINUTE_MS = 60_000;

type Props = {
  check: FuelCheck;
  takeoffTime: Date;
  nextCheck: PlannedRouteFix | null;
  now: Date;
};

function tonnes(kilograms: number): string {
  return formatTons(kilograms / TONNE);
}

type TrendProps = {
  check: FuelCheck;
};

function Trend({ check }: TrendProps) {
  const { trendKgPerHour, reports } = check;
  const first = reports.at(0);

  if (trendKgPerHour === null || first === undefined) {
    return null;
  }

  const steady = Math.abs(trendKgPerHour) < STEADY_KG_PER_HOUR;

  return (
    <p className={TINTED_MUTED}>
      {steady ? (
        "Burning to plan"
      ) : (
        <>
          Burning{" "}
          <span className="font-mono font-semibold text-gray-900 dark:text-white">
            {tonnes(Math.abs(trendKgPerHour))}t/h
          </span>{" "}
          {trendKgPerHour < 0 ? "over" : "under"} plan
        </>
      )}{" "}
      since <span className="font-mono">{fixName(first.fix.ident)}</span>:{" "}
      <span className="font-mono">
        {reports.map((report) => formatSignedTonnesFromKilograms(report.differenceKg)).join(" › ")}
      </span>
    </p>
  );
}

type NextCheckProps = {
  fix: PlannedRouteFix;
  takeoffTime: Date;
  now: Date;
};

function NextCheck({ fix, takeoffTime, now }: NextCheckProps) {
  const due = timeOverFix(takeoffTime, fix.elapsedSeconds);
  const minutes = Math.round((due.getTime() - now.getTime()) / MINUTE_MS);

  return (
    <p className={TINTED_MUTED}>
      Next check <span className="font-mono font-semibold text-gray-900 dark:text-white">{fixName(fix.ident)}</span> at{" "}
      <FormattedIcaoTime date={due} />
      {minutes > 0 && <>, in {formatCompactDuration(minutes)}</>}
    </p>
  );
}

export function FuelCheckTile({ check, takeoffTime, nextCheck, now }: Props) {
  const { latest, destination, projectedLandingKg, requiredAtDestinationKg, marginKg } = check;
  const plannedAtLatest = latest.fix.fuel.plannedOnBoard ?? latest.reportedOnBoard - latest.differenceKg;
  const reportedAt = latest.fix.fuelReport?.reportedAt ?? null;

  return (
    <section aria-label="Fuel check" className={twMerge(TINTED_TILE, "p-3")}>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">Fuel check</h3>
        <span className={TINTED_MUTED}>
          <span className="font-mono">{fixName(latest.fix.ident)}</span>
          {reportedAt !== null && (
            <>
              {" · "}
              <FormattedIcaoTime date={new Date(reportedAt)} />
            </>
          )}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="flex flex-wrap items-baseline gap-x-3">
            <FuelFigure value={tonnes(latest.reportedOnBoard)} unit="t" className="text-3xl" />
            <span className={twMerge("font-mono text-base tabular-nums", fuelReportTone(latest.fix))}>
              {formatSignedTonnesFromKilograms(latest.differenceKg)}
            </span>
          </span>
          <span className={TINTED_MUTED}>
            reported, against <span className="font-mono">{tonnes(plannedAtLatest)}t</span> planned
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-0.5 rounded-lg bg-white/70 px-2.5 py-2 dark:bg-gray-900/50">
            <FigureLabel>
              Projected at <span className="font-mono">{fixName(destination.ident)}</span>
            </FigureLabel>
            {projectedLandingKg !== null && (
              <FuelFigure value={tonnes(projectedLandingKg)} unit="t" className="text-base" />
            )}
            {destination.fuel.plannedOnBoard !== null && (
              <span className={TINTED_MUTED}>
                plan <span className="font-mono">{tonnes(destination.fuel.plannedOnBoard)}t</span>
              </span>
            )}
          </div>
          {marginKg !== null && requiredAtDestinationKg !== null && (
            <div className="flex flex-col gap-0.5 rounded-lg bg-white/70 px-2.5 py-2 dark:bg-gray-900/50">
              <FigureLabel>Over alternate and final reserve</FigureLabel>
              <FuelFigure value={formatSignedTonnesFromKilograms(marginKg)} unit="t" className="text-base" />
              <span className={TINTED_MUTED}>
                needs <span className="font-mono">{tonnes(requiredAtDestinationKg)}t</span> at{" "}
                <span className="font-mono">{fixName(destination.ident)}</span>
              </span>
            </div>
          )}
        </div>

        {(check.trendKgPerHour !== null || nextCheck !== null) && (
          <div className="flex flex-col gap-1 border-t border-gray-200 pt-3 dark:border-gray-800">
            <Trend check={check} />
            {nextCheck !== null && <NextCheck fix={nextCheck} takeoffTime={takeoffTime} now={now} />}
          </div>
        )}
      </div>
    </section>
  );
}
