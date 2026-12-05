import React from "react";
import { LuArrowRight } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { TINTED_MUTED, TINTED_TILE } from "~/features/flight/components/Briefing/tintedCard";
import { FuelFigure } from "~/features/flight/components/Fuel/FuelFigures";
import { formatTons } from "~/features/flight/components/FuelAndLoadsheet/BuildUpLine";
import { Section } from "~/features/flight/components/FuelAndLoadsheet/FuelPlan";
import { flownTrack, oceanicFixes } from "~/features/flight/model/calculation/briefingPhase.calculation";
import type { RouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import { translateOceanicDirection } from "~/features/route/i18n";
import { crossingFuel, FlightPhase, phaseFuel } from "~/features/route/model/calculation/routeFuel.calculation";
import { timeOverFix } from "~/features/route/model/calculation/routeTiming.calculation";
import { fixName } from "~/features/route/model/mapper/fixName.mapper";
import { formatElapsed } from "~/features/route/model/mapper/routeFigures.mapper";
import type { PlannedRouteFix } from "~/features/route/model/route.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

const KEY = "pb-0.5 align-bottom text-xs font-normal text-gray-500 dark:text-gray-400";
const CELL = "py-0.5 text-right align-baseline";

const PHASES: Record<FlightPhase, string> = {
  [FlightPhase.Climb]: "Climb",
  [FlightPhase.Cruise]: "Cruise",
  [FlightPhase.Descent]: "Descent",
};

const OCEANIC =
  "flex flex-col gap-3 rounded-xl border border-sky-200/80 bg-linear-135 from-sky-100/80 via-white/70 to-indigo-100/70 p-3 dark:border-sky-900/60 dark:from-sky-950/50 dark:via-gray-900/40 dark:to-indigo-950/50";

function Tonnes({ kilograms, className }: { kilograms: number | null; className?: string }) {
  if (kilograms === null) {
    return <span className="font-mono text-sm text-gray-500 dark:text-gray-400">{ABSENT}</span>;
  }

  return <FuelFigure value={formatTons(kilograms / 1000)} unit="t" className={twMerge("text-sm", className)} />;
}

function Clock({ seconds }: { seconds: number }) {
  return (
    <span className="font-mono text-xs tabular-nums text-gray-500 dark:text-gray-400">{formatElapsed(seconds)}</span>
  );
}

function Over({ fix, takeoffTime }: { fix: PlannedRouteFix; takeoffTime: Date | null }) {
  return takeoffTime === null ? (
    <span className="font-mono">{`+${formatElapsed(fix.elapsedSeconds)}`}</span>
  ) : (
    <FormattedIcaoTime date={timeOverFix(takeoffTime, fix.elapsedSeconds)} />
  );
}

export function FuelPlanRoute({ route }: { route: RouteBriefingState }) {
  const { briefing, insights, takeoffTime } = route;

  if (briefing === null) {
    return null;
  }

  const phases = phaseFuel(briefing.route.fixes);
  const crossing = crossingFuel(insights, oceanicFixes(briefing.route.fixes, briefing.oceanicCrossing));
  const track = flownTrack(briefing.oceanicCrossing);

  return (
    <>
      {phases.length > 0 && (
        <div className={twMerge(TINTED_TILE, "p-3")}>
          <Section title="Fuel by phase · Flight plan">
            <table className="w-full" aria-label="Fuel by phase">
              <thead>
                <tr>
                  <th scope="col" className={twMerge(KEY, "text-left")}>
                    <span className="sr-only">Phase</span>
                  </th>
                  <th scope="col" className={twMerge(KEY, "text-right")}>
                    Time
                  </th>
                  <th scope="col" className={twMerge(KEY, "ps-4 text-right")}>
                    Burn
                  </th>
                  <th scope="col" className={twMerge(KEY, "ps-4 text-right")}>
                    EFOB
                  </th>
                </tr>
              </thead>
              <tbody>
                {phases.map(({ phase, end, elapsedSeconds, burnKg }) => (
                  <tr key={phase}>
                    <th
                      scope="row"
                      className="py-0.5 text-left align-baseline text-xs font-normal text-gray-500 dark:text-gray-400"
                    >
                      {PHASES[phase]}{" "}
                      <span className="font-mono text-gray-400 dark:text-gray-500">to {end.ident}</span>
                    </th>
                    <td className={CELL}>
                      <Clock seconds={elapsedSeconds} />
                    </td>
                    <td className={twMerge(CELL, "ps-4")}>
                      <Tonnes kilograms={burnKg} className="font-normal text-gray-700 dark:text-gray-300" />
                    </td>
                    <td className={twMerge(CELL, "ps-4")}>
                      <Tonnes kilograms={end.fuel.plannedOnBoard} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
        </div>
      )}

      {crossing !== null && (
        <section aria-label="Oceanic crossing fuel" className={OCEANIC}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="text-xs font-bold uppercase tracking-widest text-sky-800 dark:text-sky-300">
              Oceanic crossing · Flight plan
            </h3>
            {briefing.oceanicCrossing.direction !== null && (
              <span className={TINTED_MUTED}>
                {track !== null && (
                  <>
                    Track <span className="font-mono font-semibold">{track.identifier}</span> ·{" "}
                  </>
                )}
                {translateOceanicDirection(briefing.oceanicCrossing.direction)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
            <CrossingPoint label="Entry" fix={crossing.entry} takeoffTime={takeoffTime} />
            <LuArrowRight aria-hidden={true} className="size-4 text-sky-500 dark:text-sky-400" />
            <CrossingPoint label="Exit" fix={crossing.exit} takeoffTime={takeoffTime} />
          </div>

          <dl className="grid grid-cols-3 gap-2 border-t border-sky-200/80 pt-2.5 dark:border-sky-900/60">
            <CrossingFigure label="Burn across">
              <Tonnes kilograms={crossing.burnKg} />
            </CrossingFigure>
            <CrossingFigure label="Time across">
              <FuelFigure value={formatElapsed(crossing.elapsedSeconds)} unit="h" className="text-sm" />
            </CrossingFigure>
            <CrossingFigure label="Distance">
              {crossing.distanceNm === null ? (
                <span className="font-mono text-sm text-gray-500 dark:text-gray-400">{ABSENT}</span>
              ) : (
                <FuelFigure
                  value={Math.round(crossing.distanceNm).toLocaleString("en-GB")}
                  unit="nm"
                  className="text-sm"
                />
              )}
            </CrossingFigure>
          </dl>
        </section>
      )}
    </>
  );
}

function CrossingPoint({ label, fix, takeoffTime }: { label: string; fix: PlannedRouteFix; takeoffTime: Date | null }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-white/70 px-2.5 py-2 dark:bg-gray-900/50">
      <span className={TINTED_MUTED}>
        {label} <span className="font-mono">·</span> <Over fix={fix} takeoffTime={takeoffTime} />
      </span>
      <span className="truncate font-mono text-sm font-bold text-gray-900 dark:text-white">{fixName(fix.ident)}</span>
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-xs text-gray-500 dark:text-gray-400">EFOB</span>
        <Tonnes kilograms={fix.fuel.plannedOnBoard} />
      </span>
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-xs text-gray-500 dark:text-gray-400">MFOB</span>
        <Tonnes kilograms={fix.fuel.minimumOnBoard} className="font-normal text-gray-600 dark:text-gray-300" />
      </span>
    </div>
  );
}

function CrossingFigure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
