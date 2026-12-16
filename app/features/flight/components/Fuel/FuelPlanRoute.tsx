import React from "react";
import { LuArrowRight } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { TINTED_MUTED, TINTED_TILE } from "~/features/flight/components/Briefing/tintedCard";
import { FuelFigure } from "~/features/flight/components/Fuel/FuelFigures";
import { formatTons } from "~/features/flight/components/FuelAndLoadsheet/BuildUpLine";
import { Section } from "~/features/flight/components/FuelAndLoadsheet/FuelPlan";
import { translateEtopsPointKind, translateOceanicDirection } from "~/features/route/i18n";
import {
  type EtpFuel,
  type EtpSector,
  FlightPhase,
  type PhaseFuel,
  type SectorBoundary,
} from "~/features/route/model/calculation/routeFuel.calculation";
import { timeOverFix } from "~/features/route/model/calculation/routeTiming.calculation";
import { fixName } from "~/features/route/model/mapper/fixName.mapper";
import {
  formatAltitude,
  formatDistance,
  formatElapsed,
  formatSignedTonnesFromKilograms,
} from "~/features/route/model/mapper/routeFigures.mapper";
import {
  type AlternateLeg,
  EtopsPointKind,
  type FlightFuelPlan,
  type FuelImpact,
  FuelImpactKind,
  type OceanicCrossing,
} from "~/features/route/model/route.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import { formatIcaoPosition } from "~/shared/lib/formatGeo";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

const KEY = "pb-0.5 align-bottom text-xs font-normal text-gray-500 dark:text-gray-400";
const CELL = "py-0.5 text-right align-baseline";
const ROW_HEAD = "py-0.5 text-left align-baseline text-xs font-normal text-gray-600 dark:text-gray-400";
const SECTOR =
  "flex flex-col rounded-xl border border-sky-200/80 bg-linear-135 from-sky-100/80 via-white/70 to-indigo-100/70 p-3 dark:border-sky-900/60 dark:from-sky-950/50 dark:via-gray-900/40 dark:to-indigo-950/50";
const SECTOR_RULE = "border-t border-sky-200/80 pt-3 dark:border-sky-900/60";
const TONNE = 1000;

const PHASES: Record<FlightPhase, string> = {
  [FlightPhase.Climb]: "Climb",
  [FlightPhase.Cruise]: "Cruise",
  [FlightPhase.Descent]: "Descent",
};

const IMPACTS: Record<FuelImpactKind, string> = {
  [FuelImpactKind.LevelMinus6000]: "6,000 ft lower",
  [FuelImpactKind.LevelMinus4000]: "4,000 ft lower",
  [FuelImpactKind.LevelMinus2000]: "2,000 ft lower",
  [FuelImpactKind.LevelPlus2000]: "2,000 ft higher",
  [FuelImpactKind.LevelPlus4000]: "4,000 ft higher",
  [FuelImpactKind.LevelPlus6000]: "6,000 ft higher",
  [FuelImpactKind.CostIndexHigher]: "Higher cost index",
  [FuelImpactKind.CostIndexLower]: "Lower cost index",
  [FuelImpactKind.ZeroFuelWeightPlus1000]: "1t heavier zero-fuel weight",
  [FuelImpactKind.ZeroFuelWeightMinus1000]: "1t lighter zero-fuel weight",
};

const IMPACT_ORDER = Object.values(FuelImpactKind);

type TonnesProps = {
  kilograms: number | null;
  className?: string;
};

function Tonnes({ kilograms, className }: TonnesProps) {
  if (kilograms === null) {
    return <span className="font-mono text-sm text-gray-500 dark:text-gray-400">{ABSENT}</span>;
  }

  return <FuelFigure value={formatTons(kilograms / TONNE)} unit="t" className={twMerge("text-sm", className)} />;
}

type SignedTonnesProps = {
  kilograms: number | null;
};

function SignedTonnes({ kilograms }: SignedTonnesProps) {
  if (kilograms === null) {
    return <span className="font-mono text-sm text-gray-500 dark:text-gray-400">{ABSENT}</span>;
  }

  return <FuelFigure value={formatSignedTonnesFromKilograms(kilograms)} unit="t" className="text-sm font-normal" />;
}

function signedElapsed(seconds: number | null): string {
  if (seconds === null) {
    return ABSENT;
  }

  const minutes = Math.round(seconds / 60);

  return minutes === 0 ? "0:00" : `${minutes > 0 ? "+" : "−"}${formatElapsed(Math.abs(minutes) * 60)}`;
}

function windText(knots: number | null): string | null {
  if (knots === null) {
    return null;
  }

  const rounded = Math.round(knots);

  return rounded === 0 ? "calm" : `${Math.abs(rounded)}kt ${rounded > 0 ? "tail" : "head"}`;
}

type TimeOverProps = {
  elapsedSeconds: number;
  takeoffTime: Date | null;
};

function TimeOver({ elapsedSeconds, takeoffTime }: TimeOverProps) {
  return takeoffTime === null ? (
    <span className="font-mono">{`+${formatElapsed(elapsedSeconds)}`}</span>
  ) : (
    <FormattedIcaoTime date={timeOverFix(takeoffTime, elapsedSeconds)} />
  );
}

type FuelPerFlightPhaseProps = {
  phases: PhaseFuel[];
};

export function FuelPerFlightPhase({ phases }: FuelPerFlightPhaseProps) {
  if (phases.length === 0) {
    return null;
  }

  return (
    <div className={twMerge(TINTED_TILE, "p-3")}>
      <Section title="Fuel per flight phase">
        <table className="w-full" aria-label="Fuel per flight phase">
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
                <th scope="row" className={ROW_HEAD}>
                  {PHASES[phase]} <span className="font-mono text-gray-500 dark:text-gray-400">to {end.ident}</span>
                </th>
                <td className={CELL}>
                  <span className="font-mono text-xs tabular-nums text-gray-600 dark:text-gray-400">
                    {formatElapsed(elapsedSeconds)}
                  </span>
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
  );
}

type AirportCodes = (airportId: string | null) => string | null;

function boundaryName(boundary: SectorBoundary): string {
  if (boundary.fix !== null) {
    return fixName(boundary.fix.ident);
  }

  return boundary.position === null
    ? ABSENT
    : formatIcaoPosition(boundary.position.latitude, boundary.position.longitude);
}

type BoundaryProps = {
  label: string;
  boundary: SectorBoundary;
  takeoffTime: Date | null;
};

function Boundary({ label, boundary, takeoffTime }: BoundaryProps) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-white/70 px-2.5 py-2 dark:bg-gray-900/50">
      <span className={TINTED_MUTED}>
        {label} <span className="font-mono">·</span>{" "}
        <TimeOver elapsedSeconds={boundary.elapsedSeconds} takeoffTime={takeoffTime} />
      </span>
      <span className="truncate font-mono text-sm font-bold text-gray-900 dark:text-white">
        {boundaryName(boundary)}
      </span>
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-xs text-gray-600 dark:text-gray-400">EFOB</span>
        <Tonnes kilograms={boundary.plannedOnBoard} />
      </span>
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-xs text-gray-600 dark:text-gray-400">MFOB</span>
        <Tonnes kilograms={boundary.minimumOnBoard} className="font-normal text-gray-700 dark:text-gray-300" />
      </span>
    </div>
  );
}

type EqualTimePointProps = {
  etp: EtpFuel;
  codeOf: AirportCodes;
  takeoffTime: Date | null;
};

function EqualTimePoint({ etp, codeOf, takeoffTime }: EqualTimePointProps) {
  const codes = [...etp.point.diversionAirports]
    .sort((a, b) => a.ordinal - b.ordinal)
    .map((airport) => codeOf(airport.airportId) ?? ABSENT);
  const { plannedOnBoard, criticalFuel, marginKg } = etp;
  const share =
    plannedOnBoard === null || criticalFuel === null || plannedOnBoard <= 0
      ? null
      : Math.min(100, (criticalFuel / plannedOnBoard) * 100);

  return (
    <div className={twMerge(SECTOR_RULE, "flex flex-col gap-1.5")}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs text-gray-600 dark:text-gray-400">
        <span>
          <span className="font-bold text-gray-900 dark:text-white">ETP</span>{" "}
          <span className="font-mono">{codes.join(" / ")}</span> <span className="font-mono">·</span>{" "}
          <TimeOver elapsedSeconds={etp.point.elapsedSeconds} takeoffTime={takeoffTime} />
          {etp.point.condition !== null && (
            <>
              {" "}
              <span className="font-mono">·</span> <span className="font-mono">{etp.point.condition}</span>
            </>
          )}
        </span>
        {marginKg !== null && (
          <span>
            margin <SignedTonnes kilograms={marginKg} />
          </span>
        )}
      </div>
      {share !== null && (
        <div
          className="flex h-2 overflow-hidden rounded-full border border-sky-200 bg-white/85 dark:border-sky-900 dark:bg-gray-900/60"
          aria-hidden={true}
        >
          <div className="h-full bg-sky-600 dark:bg-sky-500" style={{ width: `${share}%` }} />
          <div className="h-full flex-1 border-s-2 border-white bg-sky-200 dark:border-gray-900 dark:bg-sky-900" />
        </div>
      )}
      <div className="flex flex-wrap justify-between gap-x-3 text-xs text-gray-600 dark:text-gray-400">
        <span>
          {criticalFuel === null ? "Critical fuel not in the plan" : "Critical fuel"}{" "}
          {criticalFuel !== null && <Tonnes kilograms={criticalFuel} className="text-xs" />}
        </span>
        <span>
          EFOB at ETP <Tonnes kilograms={plannedOnBoard} className="text-xs" />
        </span>
      </div>
    </div>
  );
}

type SectorProps = {
  sector: EtpSector;
  crossing: OceanicCrossing;
  trackIdentifier: string | null;
  codeOf: AirportCodes;
  takeoffTime: Date | null;
};

export function EtpSectorFuelPlan({ sector, crossing, trackIdentifier, codeOf, takeoffTime }: SectorProps) {
  return (
    <section aria-label="ETP sector fuel plan" className={SECTOR}>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-xs font-bold uppercase tracking-widest text-sky-800 dark:text-sky-300">
          ETP sector fuel plan
        </h3>
        {crossing.direction !== null && (
          <span className={TINTED_MUTED}>
            {trackIdentifier !== null && (
              <>
                Track <span className="font-mono font-semibold">{trackIdentifier}</span> ·{" "}
              </>
            )}
            {translateOceanicDirection(crossing.direction)}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          <Boundary
            label={sector.entry.fix === null ? translateEtopsPointKind(EtopsPointKind.Entry) : "Entry"}
            boundary={sector.entry}
            takeoffTime={takeoffTime}
          />
          <LuArrowRight aria-hidden={true} className="size-4 text-sky-600 dark:text-sky-400" />
          <Boundary
            label={sector.exit.fix === null ? translateEtopsPointKind(EtopsPointKind.Exit) : "Exit"}
            boundary={sector.exit}
            takeoffTime={takeoffTime}
          />
        </div>

        <dl className={twMerge(SECTOR_RULE, "grid grid-cols-3 gap-2")}>
          <SectorFigure label="Burn across">
            <Tonnes kilograms={sector.burnKg} />
          </SectorFigure>
          <SectorFigure label="Time across">
            <FuelFigure value={formatElapsed(sector.elapsedSeconds)} unit="h" className="text-sm" />
          </SectorFigure>
          <SectorFigure label="Distance">
            {sector.distanceNm === null ? (
              <span className="font-mono text-sm text-gray-500 dark:text-gray-400">{ABSENT}</span>
            ) : (
              <FuelFigure value={formatDistance(sector.distanceNm)} unit="nm" className="text-sm" />
            )}
          </SectorFigure>
        </dl>

        {sector.equalTimePoints.map((etp) => (
          <EqualTimePoint
            key={`${etp.point.ordinal}-${etp.point.elapsedSeconds}`}
            etp={etp}
            codeOf={codeOf}
            takeoffTime={takeoffTime}
          />
        ))}
      </div>
    </section>
  );
}

type SectorFigureProps = {
  label: string;
  children: React.ReactNode;
};

function SectorFigure({ label, children }: SectorFigureProps) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-gray-600 dark:text-gray-400">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

type AlternateProps = {
  legs: AlternateLeg[];
  codeOf: AirportCodes;
  landingAtPlannedKg: number | null;
  reserveKg: number | null;
};

export function AlternateFuelPlan({ legs, codeOf, landingAtPlannedKg, reserveKg }: AlternateProps) {
  const ordered = [...legs].sort((a, b) => a.ordinal - b.ordinal);
  const planned = ordered.at(0);

  if (planned === undefined) {
    return null;
  }

  return (
    <div className={twMerge(TINTED_TILE, "p-3")}>
      <Section title="Alternate airport fuel plan">
        <table className="w-full" aria-label="Alternate airport fuel plan">
          <thead>
            <tr>
              <th scope="col" className={twMerge(KEY, "text-left")}>
                <span className="sr-only">Airport</span>
              </th>
              <th scope="col" className={twMerge(KEY, "text-right")}>
                Distance
              </th>
              <th scope="col" className={twMerge(KEY, "ps-3 text-right")}>
                Level
              </th>
              <th scope="col" className={twMerge(KEY, "ps-3 text-right")}>
                Time
              </th>
              <th scope="col" className={twMerge(KEY, "ps-3 text-right")}>
                Burn
              </th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((leg) => (
              <tr key={leg.airportId}>
                <th scope="row" className={ROW_HEAD}>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">
                    {codeOf(leg.airportId) ?? ABSENT}
                  </span>
                  {leg === planned && ordered.length > 1 && (
                    <span className="ms-1.5 text-gray-600 dark:text-gray-400">planned</span>
                  )}
                </th>
                <td className={CELL}>
                  {leg.distanceNm === null ? (
                    <span className="font-mono text-sm text-gray-500">{ABSENT}</span>
                  ) : (
                    <FuelFigure value={formatDistance(leg.distanceNm)} unit="nm" className="text-sm font-normal" />
                  )}
                </td>
                <td className={twMerge(CELL, "ps-3 font-mono text-sm")}>
                  {leg.cruiseAltitude === null ? ABSENT : formatAltitude(leg.cruiseAltitude)}
                </td>
                <td className={twMerge(CELL, "ps-3")}>
                  <span className="font-mono text-xs tabular-nums text-gray-600 dark:text-gray-400">
                    {leg.timeSeconds === null ? ABSENT : formatElapsed(leg.timeSeconds)}
                  </span>
                </td>
                <td className={twMerge(CELL, "ps-3")}>
                  <Tonnes kilograms={leg.burnKg} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(landingAtPlannedKg !== null || planned.averageWindComponent !== null) && (
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
            {landingAtPlannedKg !== null && (
              <>
                Landing at <span className="font-mono">{codeOf(planned.airportId) ?? ABSENT}</span> with{" "}
                <Tonnes kilograms={landingAtPlannedKg} className="text-xs" />
                {reserveKg !== null && (
                  <>
                    , final reserve <Tonnes kilograms={reserveKg} className="text-xs" />
                  </>
                )}
                .{" "}
              </>
            )}
            {planned.averageWindComponent !== null && <>Wind on the leg {windText(planned.averageWindComponent)}.</>}
          </p>
        )}
      </Section>
    </div>
  );
}

type WhatIfProps = {
  impacts: FuelImpact[];
};

export function WhatIf({ impacts }: WhatIfProps) {
  const ordered = [...impacts].sort((a, b) => IMPACT_ORDER.indexOf(a.kind) - IMPACT_ORDER.indexOf(b.kind));

  if (ordered.length === 0) {
    return null;
  }

  return (
    <div className={twMerge(TINTED_TILE, "p-3")}>
      <Section title="What if">
        <table className="w-full" aria-label="What if">
          <thead>
            <tr>
              <th scope="col" className={twMerge(KEY, "text-left")}>
                <span className="sr-only">Change</span>
              </th>
              <th scope="col" className={twMerge(KEY, "text-right")}>
                Trip
              </th>
              <th scope="col" className={twMerge(KEY, "ps-3 text-right")}>
                Time
              </th>
              <th scope="col" className={twMerge(KEY, "ps-3 text-right")}>
                Block
              </th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((impact) => (
              <tr key={impact.kind}>
                <th scope="row" className={ROW_HEAD}>
                  {IMPACTS[impact.kind]}
                  {impact.costIndex !== null &&
                    (impact.kind === FuelImpactKind.CostIndexHigher ||
                      impact.kind === FuelImpactKind.CostIndexLower) && (
                      <span className="ms-1 font-mono text-gray-500 dark:text-gray-400">CI {impact.costIndex}</span>
                    )}
                </th>
                <td className={CELL}>
                  <SignedTonnes kilograms={impact.burnDifferenceKg} />
                </td>
                <td className={twMerge(CELL, "ps-3")}>
                  <span className="font-mono text-xs tabular-nums text-gray-600 dark:text-gray-400">
                    {signedElapsed(impact.timeDifferenceSeconds)}
                  </span>
                </td>
                <td className={twMerge(CELL, "ps-3")}>
                  <Tonnes kilograms={impact.rampFuelKg} className="font-normal" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </div>
  );
}

function levels(plan: FlightFuelPlan): string | null {
  const altitudes = [plan.initialAltitude, ...plan.stepClimbs.map((step) => step.altitude)].filter(
    (altitude): altitude is number => altitude !== null,
  );
  const distinct = altitudes.filter((altitude, index) => altitudes.indexOf(altitude) === index);

  return distinct.length === 0 ? null : distinct.map((altitude) => formatAltitude(altitude)).join(" › ");
}

const CHIP =
  "inline-flex items-baseline gap-1.5 rounded-full border border-gray-200 bg-white/80 px-2.5 py-1 text-xs text-gray-600 dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-400";
const CHIP_FIGURE = "font-mono font-semibold text-gray-900 dark:text-white";

type ChipProps = {
  label: string;
  children: React.ReactNode;
};

function Chip({ label, children }: ChipProps) {
  return (
    <li className={CHIP}>
      {label}
      <span className={CHIP_FIGURE}>{children}</span>
    </li>
  );
}

type PlanContextProps = {
  plan: FlightFuelPlan;
};

export function PlanContext({ plan }: PlanContextProps) {
  const levelText = levels(plan);
  const wind = windText(plan.averageWindComponent);

  if (plan.costIndex === null && levelText === null && wind === null && plan.routeDistanceNm === null) {
    return null;
  }

  return (
    <ul className="flex flex-wrap gap-3" aria-label="Flight plan figures">
      {plan.costIndex !== null && <Chip label="Cost index">{plan.costIndex}</Chip>}
      {levelText !== null && <Chip label="Levels">{levelText}</Chip>}
      {wind !== null && <Chip label="Average wind">{wind}</Chip>}
      {plan.routeDistanceNm !== null && (
        <li className={CHIP}>
          Distance
          <span className={CHIP_FIGURE}>{formatDistance(plan.routeDistanceNm)}nm</span>
          ground
          {plan.airDistanceNm !== null && (
            <>
              {" · "}
              <span className={CHIP_FIGURE}>{formatDistance(plan.airDistanceNm)}nm</span>
              air
            </>
          )}
        </li>
      )}
    </ul>
  );
}
