import React from "react";
import { LuTriangleAlert } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { ColdChainRisk } from "~/features/cargo-manifest/model/cargoManifest.model";
import { FuelFigure } from "~/features/flight/components/Fuel/FuelFigures";
import { LoadsheetColdChain } from "~/features/flight/components/FuelAndLoadsheet/LoadsheetColdChain";
import { loadUnits } from "~/features/flight/model/mapper/loadsheetLoad.mapper";
import { useFlightNotoc } from "~/features/notoc/hooks/useFlightNotoc";
import { kilograms } from "~/features/notoc/model/mapper/notocForm.mapper";
import type { NotocCompartmentLoad, NotocLoadSummary, NotocStage } from "~/features/notoc/model/notoc.model";
import { toHuman } from "~/i18n/translate";
import { TINTED_MUTED, TINTED_TILE, TINTED_TITLE } from "~/shared/ui/Layout/tintedCardLayout";

const TILES = "grid grid-cols-1 gap-3 @[32rem]/loadsheet:grid-cols-2";

type Props = {
  flightId: string;
  stage: NotocStage;
};

export function LoadsheetLoad({ flightId, stage }: Props) {
  const state = useFlightNotoc(flightId, stage);

  if (state.status === "unavailable") {
    return state.gap === "failed" ? <LoadFailed /> : null;
  }

  if (state.status === "loading" || state.notoc.stage !== stage) {
    return <LoadLoading />;
  }

  const { summary, coldChain } = state.notoc.document;
  const listsRisk = coldChain.some(({ risk }) => risk !== ColdChainRisk.Low);

  return (
    <div className={twMerge(TILES, !listsRisk && "@[32rem]/loadsheet:grid-cols-1")}>
      <CompartmentsTile summary={summary} />
      {coldChain.length > 0 && <LoadsheetColdChain key={`${flightId}-${stage}`} coldChain={coldChain} />}
    </div>
  );
}

type CompartmentsTileProps = {
  summary: NotocLoadSummary;
};

function CompartmentsTile({ summary }: CompartmentsTileProps) {
  const heaviest = Math.max(...summary.compartments.map(({ weightKg }) => weightKg), 1);
  const units = loadUnits(summary);
  const spread = summary.compartments.length > 0;

  return (
    <section className={twMerge(TINTED_TILE, "gap-2.5 p-3")}>
      <h3 className={TINTED_TITLE}>Load in compartments</h3>
      {!spread && <p className={TINTED_MUTED}>This load is reported without compartments.</p>}
      <ul className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-1.5">
        {summary.compartments.map((compartment) => (
          <CompartmentLine
            key={`${compartment.deck}-${compartment.compartment}`}
            compartment={compartment}
            heaviest={heaviest}
          />
        ))}
        <li
          className={twMerge(
            "col-span-3 flex items-baseline justify-between gap-3",
            spread && "mt-1 border-t border-gray-200 pt-2.5 dark:border-gray-800",
          )}
        >
          <span className="text-sm font-semibold text-gray-900 dark:text-white">Deadload</span>
          <FuelFigure value={summary.deadloadKg.toLocaleString("en-US")} unit="kg" className="text-base" />
        </li>
      </ul>
      <p className={TINTED_MUTED}>
        Cargo {kilograms(summary.cargoKg)}
        {summary.baggageKg > 0 && ` and baggage ${kilograms(summary.baggageKg)}`}
        {units !== null && `, in ${units}`}
      </p>
    </section>
  );
}

type CompartmentLineProps = {
  compartment: NotocCompartmentLoad;
  heaviest: number;
};

function CompartmentLine({ compartment, heaviest }: CompartmentLineProps) {
  const { deck, weightKg, dryIceKg } = compartment;

  return (
    <li className="col-span-3 grid grid-cols-subgrid items-center">
      <span className={TINTED_MUTED}>{`${toHuman.cargoHold.deck(deck)} ${compartment.compartment}`}</span>
      <span aria-hidden={true} className="flex">
        <span
          className="h-1.5 min-w-1 rounded-full bg-gray-300 dark:bg-gray-600"
          style={{ width: `${(weightKg / heaviest) * 100}%` }}
        />
      </span>
      <FuelFigure value={weightKg.toLocaleString("en-US")} unit="kg" className="text-right text-sm" />
      {dryIceKg > 0 && (
        <span className={twMerge(TINTED_MUTED, "col-span-3")}>
          Dry ice <span className="font-mono tabular-nums">{kilograms(dryIceKg)}</span>
        </span>
      )}
    </li>
  );
}

function LoadFailed() {
  return (
    <p role="alert" className={twMerge(TINTED_MUTED, "flex items-start gap-2")}>
      <LuTriangleAlert aria-hidden={true} className="size-4 shrink-0" />
      The load in compartments could not be loaded. Reload the page to try again.
    </p>
  );
}

function LoadLoading() {
  return (
    <div role="status" aria-busy={true} className={TILES}>
      <span className="sr-only">Loading the load in compartments</span>
      <div className="h-56 animate-pulse rounded-xl bg-gray-100 motion-reduce:animate-none dark:bg-gray-800" />
      <div className="h-56 animate-pulse rounded-xl bg-gray-100 motion-reduce:animate-none dark:bg-gray-800" />
    </div>
  );
}
