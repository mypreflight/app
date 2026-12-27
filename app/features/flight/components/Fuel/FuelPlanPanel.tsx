import React from "react";
import { LuFuel } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { FuelCheckTile } from "~/features/flight/components/Fuel/FuelCheckTile";
import { BlockFuelChange, FuelFigure, LoadsheetIssued } from "~/features/flight/components/Fuel/FuelFigures";
import {
  AlternateFuelPlan,
  EtpSectorFuelPlan,
  FuelPerFlightPhase,
  PlanContext,
  WhatIf,
} from "~/features/flight/components/Fuel/FuelPlanRoute";
import { type ChartMark, FuelProfileChart } from "~/features/flight/components/Fuel/FuelProfileChart";
import { formatTons } from "~/features/flight/components/FuelAndLoadsheet/BuildUpLine";
import { FuelPlan } from "~/features/flight/components/FuelAndLoadsheet/FuelPlan";
import { FuelReports } from "~/features/flight/components/FuelAndLoadsheet/FuelReports";
import { type LoadsheetVariant, VariantSwitch } from "~/features/flight/components/FuelAndLoadsheet/VariantSwitch";
import { useLoadsheetVariant } from "~/features/flight/hooks/useLoadsheetVariant";
import {
  aboveMinimumTakeoffFuel,
  fuelEnduranceMinutes,
  minimumTakeoffFuel,
  plannedLandingFuel,
  plannedTakeoffFuel,
  tripCo2Tonnes,
} from "~/features/flight/model/calculation/fuelSummary.calculation";
import {
  finalisedAt,
  shownLoadsheetIssuer,
  weightChange,
} from "~/features/flight/model/calculation/loadsheets.calculation";
import { flownTrack, oceanicFixes } from "~/features/flight/model/calculation/routeMilestones.calculation";
import type { Flight, FlightLoadsheet, FuelBreakdown, Loadsheets } from "~/features/flight/model/flight.model";
import { type RouteBriefingState, usePlannedRoute } from "~/features/route/hooks/useRouteBriefing";
import {
  type EtpSector,
  etpSector,
  fuelCheck,
  fuelProfile,
  nextOceanicCheck,
  phaseFuel,
  plannedAlternate,
} from "~/features/route/model/calculation/routeFuel.calculation";
import { formatSignedTonnesFromKilograms } from "~/features/route/model/mapper/routeFigures.mapper";
import { useNow } from "~/shared/hooks/useNow";
import { formatClockDuration } from "~/shared/lib/time";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { PanelEmptyState } from "~/shared/ui/Display/PanelEmptyState";
import { TINTED_MUTED, TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

const MINUTE_MS = 60_000;
const TONNE = 1000;
const SAME_FUEL_KG = 10;
const TOP_OF_CLIMB = "TOC";
const TOP_OF_DESCENT = "TOD";

type FuelFlight = Pick<Flight, "timesheet" | "destinationAirport" | "pilot">;

type Props = {
  flight: FuelFlight;
  loadsheets: Loadsheets;
  initial?: LoadsheetVariant;
};

type RoutePlan = {
  route: RouteBriefingState;
  sector: EtpSector | null;
  codeOf: (airportId: string | null) => string | null;
};

function routePlan(route: RouteBriefingState | null): RoutePlan | null {
  if (route === null || route.briefing === null) {
    return null;
  }

  const { briefing, insights, airports } = route;
  const oceanic = oceanicFixes(briefing.route.fixes, briefing.oceanicCrossing);

  return {
    route,
    sector: etpSector(briefing.etops, briefing.route.fixes, insights, oceanic),
    codeOf: (airportId) => (airportId === null ? null : (airports.get(airportId)?.icaoCode ?? null)),
  };
}

function chartMarks(plan: RoutePlan): ChartMark[] {
  const fixes = plan.route.briefing?.route.fixes ?? [];
  const named = fixes
    .filter((fix) => fix.ident === TOP_OF_CLIMB || fix.ident === TOP_OF_DESCENT)
    .map((fix) => ({ label: fix.ident, elapsedSeconds: fix.elapsedSeconds }));
  const equalTime = (plan.sector?.equalTimePoints ?? []).map(({ point }) => ({
    label: "ETP",
    elapsedSeconds: point.elapsedSeconds,
  }));

  return [...named, ...equalTime].sort((a, b) => a.elapsedSeconds - b.elapsedSeconds);
}

export function FuelPlanPanel({ flight, loadsheets, initial }: Props) {
  const { variant, loadsheet, choose } = useLoadsheetVariant(loadsheets, initial);
  const route = usePlannedRoute();
  const now = useNow(MINUTE_MS);
  const { preliminary, final } = loadsheets;

  if (loadsheet === null) {
    return (
      <PanelEmptyState
        icon={LuFuel}
        title="No fuel plan yet"
        body="The fuel plan arrives with the preliminary loadsheet."
      />
    );
  }

  const plan = routePlan(route);
  const briefing = plan?.route.briefing ?? null;
  const fixes = briefing?.route.fixes ?? [];
  const fuelPlan = briefing?.fuelPlan ?? null;
  const alternate = plannedAlternate(fuelPlan);
  const alternateCode = plan === null || alternate === null ? null : plan.codeOf(alternate.airportId);
  const takeoffTime = plan?.route.takeoffTime ?? null;
  const elapsedNow = takeoffTime === null ? null : Math.max(0, (now.getTime() - takeoffTime.getTime()) / 1000);
  const check = takeoffTime === null ? null : fuelCheck(fixes);
  const sector = plan?.sector ?? null;
  const plannedDestinationKg = fixes.at(-1)?.fuel.plannedOnBoard ?? null;
  const fuel = loadsheet.fuel;
  const profile = fuelProfile(fixes);
  const planTakeoffKg = profile.at(0)?.plannedOnBoard ?? null;
  const loadedOverPlanKg =
    fuel === null || planTakeoffKg === null ? 0 : Math.round(plannedTakeoffFuel(fuel) * TONNE - planTakeoffKg);

  return (
    <div className="flex flex-col gap-3 [contain:inline-size]">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <VariantSwitch
          size="sm"
          value={variant}
          onChange={choose}
          hasPreliminary={preliminary !== null}
          hasFinal={final !== null}
        />
        <LoadsheetIssued
          variant={variant}
          at={variant === "final" ? finalisedAt(loadsheet) : loadsheet.issuedAt}
          issuer={shownLoadsheetIssuer(loadsheet, variant === "final", flight.pilot?.id ?? null)}
          fromSimbrief={loadsheet.flightPlanRelease !== null}
        />
      </div>

      <FuelSummary
        loadsheet={loadsheet}
        change={variant === "final" && final !== null ? weightChange("blockFuel", final, preliminary) : null}
        destination={flight.destinationAirport.icaoCode}
      />

      {fuelPlan !== null && <PlanContext plan={fuelPlan} />}

      <div className={twMerge(TINTED_TILE, "gap-3 p-3")}>
        <FuelPlan fuel={fuel} timesheet={flight.timesheet} alternate={alternateCode ?? undefined} />
        <FuelReports />
      </div>

      {check !== null && takeoffTime !== null && (
        <FuelCheckTile
          check={check}
          takeoffTime={takeoffTime}
          now={now}
          nextCheck={nextOceanicCheck(oceanicFixes(fixes, briefing?.oceanicCrossing), check.latest.fix.elapsedSeconds)}
        />
      )}

      {plan !== null && (
        <FuelProfileChart
          points={profile}
          sector={sector === null ? null : [sector.entry.elapsedSeconds, sector.exit.elapsedSeconds]}
          marks={chartMarks(plan)}
          nowSeconds={elapsedNow}
          projection={
            check === null || check.projectedLandingKg === null
              ? null
              : {
                  fromSeconds: check.latest.fix.elapsedSeconds,
                  fromKg: check.latest.reportedOnBoard,
                  toSeconds: check.destination.elapsedSeconds,
                  toKg: check.projectedLandingKg,
                }
          }
          note={
            Math.abs(loadedOverPlanKg) < SAME_FUEL_KG || planTakeoffKg === null ? undefined : (
              <PlanFuelNote planTakeoffKg={planTakeoffKg} loadedOverPlanKg={loadedOverPlanKg} variant={variant} />
            )
          }
        />
      )}

      <FuelPerFlightPhase phases={phaseFuel(fixes)} />

      {plan !== null && sector !== null && briefing !== null && (
        <EtpSectorFuelPlan
          sector={sector}
          crossing={briefing.oceanicCrossing}
          trackIdentifier={flownTrack(briefing.oceanicCrossing)?.identifier ?? null}
          codeOf={plan.codeOf}
          takeoffTime={takeoffTime}
        />
      )}

      {plan !== null && alternate !== null && fuelPlan !== null && (
        <AlternateFuelPlan
          legs={fuelPlan.alternates}
          codeOf={plan.codeOf}
          landingAtPlannedKg={
            plannedDestinationKg === null || alternate.burnKg === null ? null : plannedDestinationKg - alternate.burnKg
          }
          reserveKg={fuel === null ? null : fuel.reserve * TONNE}
        />
      )}

      {fuelPlan !== null && <WhatIf impacts={fuelPlan.impacts} />}

      {fuel !== null && <Co2Footnote fuel={fuel} />}
    </div>
  );
}

type PlanFuelNoteProps = {
  planTakeoffKg: number;
  loadedOverPlanKg: number;
  variant: LoadsheetVariant;
};

function PlanFuelNote({ planTakeoffKg, loadedOverPlanKg, variant }: PlanFuelNoteProps) {
  return (
    <>
      The route figures come from the flight plan, planned with{" "}
      <span className="font-mono">{formatTons(Math.round(planTakeoffKg / 10) / 100)}t</span> at takeoff; the {variant}{" "}
      loadsheet carries{" "}
      <span className="font-mono">{formatTons(Math.round(Math.abs(loadedOverPlanKg) / 10) / 100)}t</span>{" "}
      {loadedOverPlanKg > 0 ? "more" : "less"}.
    </>
  );
}

type Co2FootnoteProps = {
  fuel: FuelBreakdown;
};

function Co2Footnote({ fuel }: Co2FootnoteProps) {
  if (fuel.trip <= 0) {
    return null;
  }

  return (
    <p className={TINTED_MUTED}>
      Trip fuel of <span className="font-mono">{formatTons(fuel.trip)}t</span> burns to about{" "}
      <span className="font-mono">{Math.round(tripCo2Tonnes(fuel))}t</span> of CO₂.
    </p>
  );
}

type SummaryProps = {
  loadsheet: FlightLoadsheet;
  change: number | null;
  destination: string;
};

function FuelSummary({ loadsheet, change, destination }: SummaryProps) {
  const { fuel } = loadsheet;
  const endurance = fuel === null ? null : fuelEnduranceMinutes(fuel);

  return (
    <div className="grid grid-cols-2 gap-3">
      <SummaryTile
        label="Block fuel"
        meta={
          <>
            At off-block
            {change !== null && <BlockFuelChange value={change} />}
          </>
        }
      >
        <FuelFigure value={formatTons(loadsheet.blockFuel)} unit="t" className="text-base" />
      </SummaryTile>
      {fuel !== null && (
        <SummaryTile label="Takeoff fuel" meta="After taxi">
          <FuelFigure value={formatTons(plannedTakeoffFuel(fuel))} unit="t" className="text-base" />
        </SummaryTile>
      )}
      {fuel !== null && (
        <SummaryTile
          label="Planned landing fuel"
          meta={
            <>
              at <span className="font-mono">{destination}</span>
            </>
          }
        >
          <FuelFigure value={formatTons(plannedLandingFuel(fuel))} unit="t" className="text-base" />
        </SummaryTile>
      )}
      {fuel !== null && endurance !== null && (
        <SummaryTile
          label="Fuel endurance"
          meta={
            <>
              at <FuelFigure value={formatTons(fuel.averageFuelFlow ?? 0)} unit="t/h" className="font-normal" /> average
              flow
            </>
          }
        >
          <FuelFigure value={formatClockDuration(endurance)} unit="h" className="text-base" />
        </SummaryTile>
      )}
      {fuel !== null && (
        <SummaryTile
          label="Above minimum takeoff fuel"
          meta={
            <>
              minimum <FuelFigure value={formatTons(minimumTakeoffFuel(fuel))} unit="t" className="font-normal" />
            </>
          }
        >
          <FuelFigure
            value={formatSignedTonnesFromKilograms(Math.round(aboveMinimumTakeoffFuel(fuel) * TONNE))}
            unit="t"
            className="text-base"
          />
        </SummaryTile>
      )}
    </div>
  );
}

type TileProps = {
  label: string;
  meta: React.ReactNode;
  children: React.ReactNode;
};

function SummaryTile({ label, meta, children }: TileProps) {
  return (
    <div className={twMerge(TINTED_TILE, "gap-0.5 px-3 py-2 odd:last:col-span-2")}>
      <FigureLabel>{label}</FigureLabel>
      <span>{children}</span>
      {meta !== null && <span className={twMerge(TINTED_MUTED, "flex items-baseline gap-1")}>{meta}</span>}
    </div>
  );
}
