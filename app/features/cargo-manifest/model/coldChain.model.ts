import type { ColdChain } from "~/features/cargo-manifest/model/cargoManifest.model";

export type ColdChainEntry = {
  awb: string;
  description: string;
  coldChain: ColdChain;
  exposureFraction: number;
  marginFraction: number;
};
