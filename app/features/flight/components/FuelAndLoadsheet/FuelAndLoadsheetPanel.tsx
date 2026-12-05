import { Button } from "flowbite-react";
import React, { useState } from "react";
import { HiInformationCircle, HiPencil } from "react-icons/hi";
import { CrewColumn } from "~/features/flight/components/FuelAndLoadsheet/CrewColumn";
import { FuelPlan } from "~/features/flight/components/FuelAndLoadsheet/FuelPlan";
import { FuelReports } from "~/features/flight/components/FuelAndLoadsheet/FuelReports";
import { LoadsheetFigures } from "~/features/flight/components/FuelAndLoadsheet/LoadsheetFigures";
import { type LoadsheetVariant, VariantSwitch } from "~/features/flight/components/FuelAndLoadsheet/VariantSwitch";
import type { FlightServiceType, Loadsheet, Timesheet } from "~/features/flight/model/flight.model";
import { CardHeader } from "~/shared/ui/Layout/CardHeader";
import { CardToolbar } from "~/shared/ui/Layout/CardToolbar";
import { Container } from "~/shared/ui/Layout/Container";

type Props = {
  flightId: string;
  serviceType: FlightServiceType;
  preliminary: Loadsheet | null;
  final: Loadsheet | null;
  timesheet: Timesheet;
  canEditPreliminary?: boolean;
  onEditPreliminary?: () => void;
  arrangement?: "row" | "cards";
  withCrew?: boolean;
};

export function FuelAndLoadsheetPanel({
  flightId,
  serviceType,
  preliminary,
  final,
  timesheet,
  canEditPreliminary,
  onEditPreliminary,
  arrangement = "row",
  withCrew = true,
}: Props) {
  const hasPreliminary = preliminary !== null;
  const hasFinal = final !== null;
  const defaultVariant: LoadsheetVariant = hasFinal ? "final" : "preliminary";

  const [fuelVariant, setFuelVariant] = useState<LoadsheetVariant>(defaultVariant);
  const [loadVariant, setLoadVariant] = useState<LoadsheetVariant>(defaultVariant);

  const fuelLoadsheet = fuelVariant === "final" ? final : preliminary;
  const loadLoadsheet = loadVariant === "final" ? final : preliminary;
  const hasAny = hasPreliminary || hasFinal;
  const showEditPreliminary =
    loadVariant === "preliminary" && Boolean(canEditPreliminary) && Boolean(onEditPreliminary);

  const isRow = arrangement === "row";

  const cards = (
    <>
      <Container className={isRow ? "lg:col-span-1" : undefined} header={<CardHeader title="Fuel" />}>
        {hasAny && (
          <CardToolbar>
            <VariantSwitch
              value={fuelVariant}
              onChange={setFuelVariant}
              hasPreliminary={hasPreliminary}
              hasFinal={hasFinal}
            />
          </CardToolbar>
        )}
        {fuelLoadsheet ? <FuelPlan fuel={fuelLoadsheet.fuel} timesheet={timesheet} /> : <EmptyState />}
        <FuelReports />
      </Container>

      <Container
        className={isRow ? "@container lg:col-span-2" : "@container"}
        header={<CardHeader title="Loadsheet" />}
      >
        {hasAny && (
          <CardToolbar>
            <VariantSwitch
              value={loadVariant}
              onChange={setLoadVariant}
              hasPreliminary={hasPreliminary}
              hasFinal={hasFinal}
            />
          </CardToolbar>
        )}
        {loadLoadsheet ? (
          <LoadsheetFigures
            flightId={flightId}
            loadsheet={loadLoadsheet}
            variant={loadVariant}
            serviceType={serviceType}
          />
        ) : (
          <EmptyState />
        )}

        {showEditPreliminary && (
          <div className="mt-auto flex justify-end border-t border-gray-200 pt-3 dark:border-gray-800">
            <Button color="gray" outline size="xs" onClick={onEditPreliminary}>
              <HiPencil className="me-1.5" />
              {hasPreliminary ? "Update" : "Fill"}
            </Button>
          </div>
        )}
      </Container>

      {withCrew && <CrewColumn flightId={flightId} />}
    </>
  );

  return isRow ? <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">{cards}</div> : cards;
}

function EmptyState() {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-dashed border-gray-300 bg-gray-50/40 px-4 py-5 text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400">
      <HiInformationCircle className="size-5 shrink-0 text-gray-500 dark:text-gray-400" />
      <span>No loadsheet has been issued yet.</span>
    </div>
  );
}
