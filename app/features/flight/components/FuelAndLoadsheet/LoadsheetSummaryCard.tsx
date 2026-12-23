import React from "react";
import { twMerge } from "tailwind-merge";
import { FuelFigure, LoadsheetRevisionIssued } from "~/features/flight/components/Fuel/FuelFigures";
import { formatTons } from "~/features/flight/components/FuelAndLoadsheet/BuildUpLine";
import { ContainersIllustration } from "~/features/flight/components/FuelAndLoadsheet/ContainersIllustration";
import { LoadsheetChange } from "~/features/flight/components/FuelAndLoadsheet/LoadsheetChange";
import { LoadsheetLoad } from "~/features/flight/components/FuelAndLoadsheet/LoadsheetLoad";
import { type LoadsheetVariant, VariantSwitch } from "~/features/flight/components/FuelAndLoadsheet/VariantSwitch";
import { useLoadsheetVariant } from "~/features/flight/hooks/useLoadsheetVariant";
import { finalisedAt, loadsheetIssuer, weightChange } from "~/features/flight/model/calculation/loadsheets.calculation";
import type { Flight, Loadsheets } from "~/features/flight/model/flight.model";
import { NotocStage } from "~/features/notoc/model/notoc.model";
import { Container } from "~/shared/ui/Layout/Container";
import {
  TINTED_CARD,
  TINTED_FOOTER,
  TINTED_MUTED,
  TINTED_STILL,
  TINTED_TILE,
  TINTED_TITLE,
} from "~/shared/ui/Layout/tintedCardLayout";

const CAPTIONS: Record<LoadsheetVariant, string> = {
  preliminary: "Zero fuel weight on the preliminary loadsheet",
  final: "Zero fuel weight on the final loadsheet",
};

const STAGES: Record<LoadsheetVariant, NotocStage> = {
  preliminary: NotocStage.Preliminary,
  final: NotocStage.Final,
};

type Props = {
  flight: Pick<Flight, "id" | "pilot">;
  loadsheets: Loadsheets;
  preliminaryActions?: React.ReactNode;
  className?: string;
};

export function LoadsheetSummaryCard({ flight, loadsheets, preliminaryActions, className }: Props) {
  const { preliminary, final } = loadsheets;
  const { variant, loadsheet, choose } = useLoadsheetVariant(loadsheets);
  const isFinal = variant === "final";
  const before = isFinal ? preliminary : null;
  const zeroFuelWeightChange = loadsheet === null ? null : weightChange("zeroFuelWeight", loadsheet, before);
  const actions = isFinal ? undefined : preliminaryActions;

  return (
    <Container padding="spacious" className={twMerge("@container/loadsheet", TINTED_CARD, TINTED_STILL, className)}>
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className={TINTED_TITLE}>Loadsheet</h2>
        {loadsheet !== null && (
          <VariantSwitch
            size="sm"
            value={variant}
            onChange={choose}
            hasPreliminary={preliminary !== null}
            hasFinal={final !== null}
          />
        )}
      </div>

      {loadsheet === null ? (
        <p className={TINTED_MUTED}>No loadsheet has been issued yet.</p>
      ) : (
        <>
          <div className="relative @[20rem]/loadsheet:flex @[20rem]/loadsheet:min-h-17 @[20rem]/loadsheet:items-center @[20rem]/loadsheet:pe-34">
            <p className="flex flex-col gap-1.5">
              <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <FuelFigure
                  value={formatTons(loadsheet.zeroFuelWeight)}
                  unit="t"
                  className="text-3xl/none"
                  unitClassName="text-sm"
                />
                {zeroFuelWeightChange !== null && (
                  <LoadsheetChange value={zeroFuelWeightChange} format={formatTons} unit="t" />
                )}
              </span>
              <span className={TINTED_MUTED}>{CAPTIONS[variant]}</span>
            </p>
            <ContainersIllustration className="pointer-events-none absolute end-0 bottom-0 hidden h-15 @[20rem]/loadsheet:block" />
          </div>

          <dl className="grid grid-cols-2 gap-3">
            <WeightTile label="Payload" value={loadsheet.payload} change={weightChange("payload", loadsheet, before)} />
            <WeightTile label="Cargo" value={loadsheet.cargo} change={weightChange("cargo", loadsheet, before)} />
          </dl>

          <LoadsheetLoad flightId={flight.id} stage={STAGES[variant]} />
        </>
      )}

      {(loadsheet !== null || actions !== undefined) && (
        <div className={twMerge(TINTED_FOOTER, "flex-wrap gap-y-2")}>
          {loadsheet !== null && (
            <LoadsheetRevisionIssued
              revision={loadsheet.revision}
              at={isFinal ? finalisedAt(loadsheet) : loadsheet.issuedAt}
              issuer={isFinal ? loadsheetIssuer(loadsheet, flight.pilot?.id ?? null) : null}
              className="min-w-0"
            />
          )}
          {actions !== undefined && <div className="ms-auto flex flex-wrap justify-end gap-2">{actions}</div>}
        </div>
      )}
    </Container>
  );
}

type WeightTileProps = {
  label: string;
  value: number;
  change: number | null;
};

function WeightTile({ label, value, change }: WeightTileProps) {
  return (
    <div className={twMerge(TINTED_TILE, "gap-1 px-3 py-2.5")}>
      <dt className={TINTED_MUTED}>{label}</dt>
      <dd className="flex flex-wrap items-baseline gap-x-1.5">
        <FuelFigure value={formatTons(value)} unit="t" className="text-base" />
        {change !== null && <LoadsheetChange value={change} format={formatTons} unit="t" size="tile" />}
      </dd>
    </div>
  );
}
