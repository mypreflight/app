import { ColdChainRisk } from "~/features/cargo-manifest/model/cargoManifest.model";
import type { NotocColdChain, NotocLoadSummary } from "~/features/notoc/model/notoc.model";
import { toHuman } from "~/i18n/translate";

const LIST = new Intl.ListFormat("en-GB", { type: "conjunction" });

function counted(count: number, one: string, many: string): string[] {
  return count === 0 ? [] : [`${count} ${count === 1 ? one : many}`];
}

export function loadUnits({ containerCount, palletCount, looseLotCount }: NotocLoadSummary): string | null {
  const units = [
    ...counted(containerCount, "container", "containers"),
    ...counted(palletCount, "pallet", "pallets"),
    ...counted(looseLotCount, "loose lot", "loose lots"),
  ];

  return units.length === 0 ? null : LIST.format(units);
}

export function coldChainSummary(coldChain: NotocColdChain[]): string {
  const shipments = coldChain.length === 1 ? "1 shipment" : `${coldChain.length} shipments`;
  const atRisk = [ColdChainRisk.High, ColdChainRisk.Elevated].flatMap((risk) => {
    const count = coldChain.filter((assessment) => assessment.risk === risk).length;

    return count === 0 ? [] : [`${count} at ${toHuman.cargoManifest.coldChainRisk(risk).toLowerCase()} risk`];
  });

  if (atRisk.length > 0) {
    return `${shipments}, ${LIST.format(atRisk)}`;
  }

  return coldChain.length === 1 ? `${shipments}, low risk` : `${shipments}, all low risk`;
}

export function coldChainUnfoldLabel(shipments: number): string {
  return shipments === 1 ? "Show the shipment" : `Show all ${shipments} shipments`;
}

export function coldChainFoldLabel(atRisk: number): string {
  return atRisk === 0 ? "Hide shipments" : "Show only shipments at risk";
}
