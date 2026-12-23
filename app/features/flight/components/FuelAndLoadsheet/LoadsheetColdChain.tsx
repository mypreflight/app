import { Badge } from "flowbite-react";
import React, { useId, useMemo, useState } from "react";
import { twMerge } from "tailwind-merge";
import { ColdChainRisk } from "~/features/cargo-manifest/model/cargoManifest.model";
import { coldChainExplanationOf } from "~/features/cargo-manifest/model/mapper/cargoWording.mapper";
import { FuelFigure } from "~/features/flight/components/Fuel/FuelFigures";
import { coldChainGroups } from "~/features/flight/model/calculation/loadsheetLoad.calculation";
import type { ColdChainGroup } from "~/features/flight/model/loadsheetLoad.model";
import {
  coldChainFoldLabel,
  coldChainSummary,
  coldChainUnfoldLabel,
} from "~/features/flight/model/mapper/loadsheetLoad.mapper";
import type { NotocColdChain } from "~/features/notoc/model/notoc.model";
import { toHuman } from "~/i18n/translate";
import { TINTED_MUTED, TINTED_TILE, TINTED_TITLE } from "~/shared/ui/Layout/tintedCardLayout";

const RISK_COLOR: Record<ColdChainRisk, string> = {
  [ColdChainRisk.High]: "failure",
  [ColdChainRisk.Elevated]: "warning",
  [ColdChainRisk.Low]: "gray",
};

type Props = {
  coldChain: NotocColdChain[];
};

export function LoadsheetColdChain({ coldChain }: Props) {
  const listId = useId();
  const [expanded, setExpanded] = useState(false);
  const groups = useMemo(() => coldChainGroups(coldChain), [coldChain]);

  const atRisk = groups.filter(({ assessment }) => assessment.risk !== ColdChainRisk.Low);
  const folds = atRisk.length < groups.length;
  const shown = expanded ? groups : atRisk;

  return (
    <section className={twMerge(TINTED_TILE, "gap-1 p-3")}>
      <h3 className={TINTED_TITLE}>Cold chain</h3>
      <p className={twMerge(TINTED_MUTED, shown.length === 0 && "mb-2")}>{coldChainSummary(coldChain)}</p>
      <ul
        id={listId}
        hidden={shown.length === 0}
        className={twMerge("mt-1 divide-y divide-gray-200 dark:divide-gray-800", !folds && "-mb-2")}
      >
        {shown.map((group) => (
          <ColdChainLine key={group.assessment.awb} group={group} />
        ))}
      </ul>
      {folds && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded(!expanded)}
          className="-mx-3 mt-auto -mb-3 cursor-pointer rounded-b-xl border-t border-gray-200 px-3 py-2.5 text-start text-xs font-semibold text-indigo-700 hover:bg-indigo-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 dark:border-gray-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
        >
          {expanded ? coldChainFoldLabel(atRisk.length) : coldChainUnfoldLabel(coldChain.length)}
        </button>
      )}
    </section>
  );
}

type ColdChainLineProps = {
  group: ColdChainGroup;
};

function ColdChainLine({ group: { assessment, shipments } }: ColdChainLineProps) {
  const { description, regime, risk, marginHours } = assessment;
  const routine = risk === ColdChainRisk.Low;

  return (
    <li className="flex items-start justify-between gap-3 py-2">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-xs font-semibold text-gray-900 dark:text-white">
          {description}
          {shipments > 1 && (
            <span className="ms-1.5 font-mono font-normal text-gray-500 dark:text-gray-400">
              <span aria-hidden={true}>×{shipments}</span>
              <span className="sr-only">{shipments} shipments</span>
            </span>
          )}
        </span>
        <span className={TINTED_MUTED}>{toHuman.cargoManifest.coldChainRegime(regime)}</span>
        {!routine && <span className={TINTED_MUTED}>{coldChainExplanationOf(assessment)}</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className={TINTED_MUTED}>
          <FuelFigure value={String(marginHours)} unit="h" className="text-xs" /> margin
        </span>
        {!routine && (
          <Badge color={RISK_COLOR[risk]} size="xs" className="px-1.5 py-0 text-xs">
            {toHuman.cargoManifest.coldChainRisk(risk)}
          </Badge>
        )}
      </span>
    </li>
  );
}
