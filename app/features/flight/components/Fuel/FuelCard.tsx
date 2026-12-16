import React, { useState } from "react";
import type { IconType } from "react-icons";
import { LuArrowDownToLine, LuChevronRight, LuClock, LuLifeBuoy } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { BriefingDocumentDrawer } from "~/features/flight/components/Briefing/BriefingDocumentDrawer";
import { OPENED_FROM_BRIEFING } from "~/features/flight/components/Briefing/BriefingDocumentLink";
import {
  TINTED_CARD,
  TINTED_FOOTER,
  TINTED_MUTED,
  TINTED_OPENER,
  TINTED_PANEL,
  TINTED_TITLE,
} from "~/features/flight/components/Briefing/tintedCard";
import { BlockFuelChange, FuelFigure, LoadsheetRevisionIssued } from "~/features/flight/components/Fuel/FuelFigures";
import { FuelPlanPanel } from "~/features/flight/components/Fuel/FuelPlanPanel";
import { RefuellerIllustration } from "~/features/flight/components/Fuel/RefuellerIllustration";
import { formatTons } from "~/features/flight/components/FuelAndLoadsheet/BuildUpLine";
import type { LoadsheetVariant } from "~/features/flight/components/FuelAndLoadsheet/VariantSwitch";
import { VariantSwitch } from "~/features/flight/components/FuelAndLoadsheet/VariantSwitch";
import { type LoadsheetSelection, useLoadsheetVariant } from "~/features/flight/hooks/useLoadsheetVariant";
import { BriefingDocument } from "~/features/flight/model/briefingPhase.model";
import {
  blockFuelChange,
  fuelEnduranceMinutes,
  plannedLandingFuel,
} from "~/features/flight/model/calculation/fuelSummary.calculation";
import { finalisedAt, loadsheetIssuer } from "~/features/flight/model/calculation/loadsheets.calculation";
import type { Flight, FuelBreakdown, Loadsheets } from "~/features/flight/model/flight.model";
import { usePlannedRoute } from "~/features/route/hooks/useRouteBriefing";
import { plannedAlternate } from "~/features/route/model/calculation/routeFuel.calculation";
import { formatClockDuration } from "~/shared/lib/time";
import { Container } from "~/shared/ui/Layout/Container";

const CAPTIONS: Record<LoadsheetVariant, string> = {
  preliminary: "Block fuel on the preliminary loadsheet",
  final: "Block fuel on the final loadsheet",
};

const OPENER = "Fuel plan";

type FuelFlight = Pick<Flight, "timesheet" | "destinationAirport" | "destinationAlternates" | "pilot">;

function useAlternateCodes(flight: FuelFlight): string[] {
  const route = usePlannedRoute();
  const planned = plannedAlternate(route?.briefing?.fuelPlan);
  const code = planned === null ? undefined : route?.airports.get(planned.airportId)?.icaoCode;

  return code === undefined ? flight.destinationAlternates.map((airport) => airport.icaoCode) : [code];
}

type BriefingFuelCardProps = {
  flight: FuelFlight;
  loadsheets: Loadsheets;
  href: string;
};

export function BriefingFuelCard({ flight, loadsheets, href }: BriefingFuelCardProps) {
  const selection = useLoadsheetVariant(loadsheets);
  const alternates = useAlternateCodes(flight);

  return (
    <FuelCard
      loadsheets={loadsheets}
      pilotId={flight.pilot?.id ?? null}
      selection={selection}
      alternates={alternates}
      opener={<FuelPlanLink href={href} />}
    />
  );
}

type FlightFuelCardProps = {
  flight: FuelFlight;
  loadsheets: Loadsheets;
  className?: string;
};

export function FlightFuelCard({ flight, loadsheets, className }: FlightFuelCardProps) {
  const selection = useLoadsheetVariant(loadsheets);
  const alternates = useAlternateCodes(flight);
  const [open, setOpen] = useState(false);

  return (
    <>
      <FuelCard
        loadsheets={loadsheets}
        pilotId={flight.pilot?.id ?? null}
        selection={selection}
        alternates={alternates}
        className={className}
        opener={<FuelPlanButton onClick={() => setOpen(true)} />}
      />
      {open && (
        <BriefingDocumentDrawer title={OPENER} width="content" className={TINTED_PANEL} onClose={() => setOpen(false)}>
          <FuelPlanPanel flight={flight} loadsheets={loadsheets} initial={selection.variant} />
        </BriefingDocumentDrawer>
      )}
    </>
  );
}

type FuelPlanLinkProps = {
  href: string;
};

export function FuelPlanLink({ href }: FuelPlanLinkProps) {
  return (
    <Link
      to={href}
      state={OPENED_FROM_BRIEFING}
      data-briefing-document={BriefingDocument.Fuel}
      className={TINTED_OPENER}
    >
      {OPENER}
      <LuChevronRight aria-hidden={true} className="size-3.5" />
    </Link>
  );
}

type FuelPlanButtonProps = {
  onClick: () => void;
};

export function FuelPlanButton({ onClick }: FuelPlanButtonProps) {
  return (
    <button type="button" onClick={onClick} className={TINTED_OPENER}>
      {OPENER}
      <LuChevronRight aria-hidden={true} className="size-3.5" />
    </button>
  );
}

type Props = {
  loadsheets: Loadsheets;
  pilotId: string | null;
  selection: LoadsheetSelection;
  alternates: string[];
  opener: React.ReactNode;
  className?: string;
};

export function FuelCard({ loadsheets, pilotId, selection, alternates, opener, className }: Props) {
  const { preliminary, final } = loadsheets;
  const { variant, loadsheet, choose } = selection;
  const change = variant === "final" && final !== null ? blockFuelChange(final, preliminary) : null;

  return (
    <Container padding="spacious" className={twMerge("@container/fuel", TINTED_CARD, className)}>
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className={TINTED_TITLE}>Fuel</h2>
        {loadsheet !== null && (
          <div className="relative z-10">
            <VariantSwitch
              size="sm"
              value={variant}
              onChange={choose}
              hasPreliminary={preliminary !== null}
              hasFinal={final !== null}
            />
          </div>
        )}
      </div>

      {loadsheet === null ? (
        <p className={TINTED_MUTED}>No loadsheet has been issued yet.</p>
      ) : (
        <>
          <div className="flex items-center gap-4">
            <RefuellerIllustration className="hidden h-15 w-auto shrink-0 @[19rem]/fuel:block" />
            <p className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <FuelFigure
                  value={formatTons(loadsheet.blockFuel)}
                  unit="t"
                  className="text-3xl/none"
                  unitClassName="text-sm"
                />
                {change !== null && <BlockFuelChange value={change} />}
              </span>
              <span className={TINTED_MUTED}>{CAPTIONS[variant]}</span>
            </p>
          </div>

          {loadsheet.fuel === null ? (
            <p className={twMerge(TINTED_MUTED, "border-t border-gray-200 pt-3 dark:border-gray-800")}>
              This loadsheet carries no fuel breakdown.
            </p>
          ) : (
            <FuelFacts fuel={loadsheet.fuel} alternates={alternates} />
          )}

          <div className={TINTED_FOOTER}>
            <LoadsheetRevisionIssued
              revision={loadsheet.revision}
              at={variant === "final" ? finalisedAt(loadsheet) : loadsheet.issuedAt}
              issuer={variant === "final" ? loadsheetIssuer(loadsheet, pilotId) : null}
              className="min-w-0"
            />
            {opener}
          </div>
        </>
      )}
    </Container>
  );
}

type FuelFactsProps = {
  fuel: FuelBreakdown;
  alternates: string[];
};

function FuelFacts({ fuel, alternates }: FuelFactsProps) {
  const endurance = fuelEnduranceMinutes(fuel);

  return (
    <ul className="flex flex-col gap-2 border-t border-gray-200 pt-3 dark:border-gray-800">
      {endurance !== null && (
        <Fact icon={LuClock} label="Fuel endurance">
          <span className="font-normal text-gray-500 dark:text-gray-400">~</span>
          <FuelFigure value={formatClockDuration(endurance)} unit="h" className="text-sm" />
        </Fact>
      )}
      <Fact icon={LuArrowDownToLine} label="Planned landing fuel">
        <FuelFigure value={plannedLandingFuel(fuel).toFixed(1)} unit="t" className="text-sm" />
      </Fact>
      <Fact
        icon={LuLifeBuoy}
        label={
          <>
            Final reserve
            {alternates.length > 0 && (
              <span className="text-gray-500 dark:text-gray-400">
                {" ("}
                <span className="font-mono">{alternates.join(", ")}</span>
                {alternates.length > 1 ? " as alternates)" : " as alternate)"}
              </span>
            )}
          </>
        }
      >
        <FuelFigure value={fuel.reserve.toFixed(1)} unit="t" className="text-sm" />
      </Fact>
    </ul>
  );
}

type FactProps = {
  icon: IconType;
  label: React.ReactNode;
  children: React.ReactNode;
};

function Fact({ icon: Icon, label, children }: FactProps) {
  return (
    <li className="flex items-baseline gap-2">
      <Icon
        aria-hidden={true}
        strokeWidth={1.75}
        className="size-4 shrink-0 self-center text-gray-500 dark:text-gray-400"
      />
      <span className={twMerge(TINTED_MUTED, "min-w-0 flex-1")}>{label}</span>
      <span className="shrink-0 font-mono text-sm">{children}</span>
    </li>
  );
}
