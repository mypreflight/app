import React from "react";
import { LuFuel } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { TINTED_MUTED, TINTED_TILE } from "~/features/flight/components/Briefing/tintedCard";
import { BlockFuelChange, FuelFigure, LoadsheetIssued } from "~/features/flight/components/Fuel/FuelFigures";
import { FuelPlanRoute } from "~/features/flight/components/Fuel/FuelPlanRoute";
import { formatTons } from "~/features/flight/components/FuelAndLoadsheet/BuildUpLine";
import { FuelPlan } from "~/features/flight/components/FuelAndLoadsheet/FuelPlan";
import { FuelReports } from "~/features/flight/components/FuelAndLoadsheet/FuelReports";
import { type LoadsheetVariant, VariantSwitch } from "~/features/flight/components/FuelAndLoadsheet/VariantSwitch";
import { useLoadsheetVariant } from "~/features/flight/hooks/useLoadsheetVariant";
import {
  blockFuelChange,
  fuelEnduranceMinutes,
  plannedLandingFuel,
  plannedTakeoffFuel,
} from "~/features/flight/model/calculation/fuelSummary.calculation";
import type { Flight, FlightLoadsheet, Loadsheets } from "~/features/flight/model/flight.model";
import { usePlannedRoute } from "~/features/route/hooks/useRouteBriefing";
import { formatClockDuration } from "~/shared/lib/time";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { PanelEmptyState } from "~/shared/ui/Display/PanelEmptyState";

type FuelFlight = Pick<Flight, "timesheet" | "destinationAirport">;

type Props = {
  flight: FuelFlight;
  loadsheets: Loadsheets;
  initial?: LoadsheetVariant;
};

export function FuelPlanPanel({ flight, loadsheets, initial }: Props) {
  const { variant, loadsheet, choose } = useLoadsheetVariant(loadsheets, initial);
  const route = usePlannedRoute();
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <VariantSwitch
          size="sm"
          value={variant}
          onChange={choose}
          hasPreliminary={preliminary !== null}
          hasFinal={final !== null}
        />
        <LoadsheetIssued variant={variant} at={loadsheet.issuedAt} />
      </div>

      <FuelSummary
        loadsheet={loadsheet}
        change={variant === "final" && final !== null ? blockFuelChange(final, preliminary) : null}
        destination={flight.destinationAirport.icaoCode}
      />

      <div className={twMerge(TINTED_TILE, "gap-3 p-3")}>
        <FuelPlan fuel={loadsheet.fuel} timesheet={flight.timesheet} />
        <FuelReports />
      </div>

      {route !== null && <FuelPlanRoute route={route} />}
    </div>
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
    <div className="grid grid-cols-2 gap-2">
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
