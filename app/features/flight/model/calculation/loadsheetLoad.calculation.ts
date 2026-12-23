import { ColdChainRisk } from "~/features/cargo-manifest/model/cargoManifest.model";
import type { ColdChainGroup } from "~/features/flight/model/loadsheetLoad.model";
import type { NotocColdChain } from "~/features/notoc/model/notoc.model";

const RISK_ORDER: Record<ColdChainRisk, number> = {
  [ColdChainRisk.High]: 0,
  [ColdChainRisk.Elevated]: 1,
  [ColdChainRisk.Low]: 2,
};

function groupKey({ description, regime, risk, solution, enduranceHours, exposureHours, reason }: NotocColdChain) {
  return JSON.stringify([description, regime, risk, solution, enduranceHours, exposureHours, reason]);
}

export function coldChainGroups(coldChain: NotocColdChain[]): ColdChainGroup[] {
  const groups = new Map<string, ColdChainGroup>();

  for (const assessment of coldChain) {
    const key = groupKey(assessment);
    const group = groups.get(key);

    if (group === undefined) {
      groups.set(key, { assessment, shipments: 1 });
    } else {
      group.shipments += 1;
    }
  }

  return [...groups.values()].sort(
    ({ assessment: a }, { assessment: b }) =>
      RISK_ORDER[a.risk] - RISK_ORDER[b.risk] ||
      a.marginHours - b.marginHours ||
      a.description.localeCompare(b.description),
  );
}
