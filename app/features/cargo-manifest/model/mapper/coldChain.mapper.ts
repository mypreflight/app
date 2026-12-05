import type { ColdChain } from "~/features/cargo-manifest/model/cargoManifest.model";

export function temperatureBand(coldChain: ColdChain): string {
  return `${coldChain.minC} to ${coldChain.maxC} °C`;
}
