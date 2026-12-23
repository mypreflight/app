import { Button } from "flowbite-react";
import React from "react";
import { HiPencil } from "react-icons/hi";
import { LuRefreshCw } from "react-icons/lu";
import { LoadsheetSummaryCard } from "~/features/flight/components/FuelAndLoadsheet/LoadsheetSummaryCard";
import type { Flight, Loadsheets } from "~/features/flight/model/flight.model";

type Props = {
  flight: Pick<Flight, "id" | "pilot">;
  loadsheets: Loadsheets;
  fuel: React.ReactNode;
  canEditPreliminary?: boolean;
  onEditPreliminary?: () => void;
  onRegeneratePreliminary?: () => void;
  arrangement?: "row" | "cards";
  crew?: React.ReactNode;
};

export function FuelAndLoadsheetPanel({
  flight,
  loadsheets,
  fuel,
  canEditPreliminary = false,
  onEditPreliminary,
  onRegeneratePreliminary,
  arrangement = "row",
  crew,
}: Props) {
  const isRow = arrangement === "row";
  const hasPreliminary = loadsheets.preliminary !== null;

  const cards = (
    <>
      {fuel}

      <LoadsheetSummaryCard
        flight={flight}
        loadsheets={loadsheets}
        className={isRow ? "lg:col-span-2" : undefined}
        preliminaryActions={
          canEditPreliminary && onEditPreliminary !== undefined ? (
            <>
              {hasPreliminary && onRegeneratePreliminary !== undefined && (
                <Button color="gray" outline size="xs" onClick={onRegeneratePreliminary}>
                  <LuRefreshCw className="me-1.5" />
                  Regenerate manifest
                </Button>
              )}
              <Button color="gray" outline size="xs" onClick={onEditPreliminary}>
                <HiPencil className="me-1.5" />
                {hasPreliminary ? "Update" : "Fill"}
              </Button>
            </>
          ) : undefined
        }
      />

      {crew}
    </>
  );

  return isRow ? <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">{cards}</div> : cards;
}
