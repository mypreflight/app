import type { HoldVariant } from "~/features/cargo-hold/model/cargoHold.model";
import type { FlightCargoManifest } from "~/features/cargo-manifest/model/cargoManifest.model";
import type { FlightServiceType } from "~/features/flight";

export enum AdvisoryOutcome {
  Raised = "raised",
  Clear = "clear",
  NotApplicable = "not_applicable",
}

export type AdvisoryFinding = {
  headline: string;
  basis: string[];
};

export type AdvisoryCheck = {
  key: string;
  label: string;
  outcome: AdvisoryOutcome;
  reason: string | null;
  findings: AdvisoryFinding[];
};

export type AdvisoryInput = {
  manifest: FlightCargoManifest;
  variant: HoldVariant | null;
  serviceType: FlightServiceType;
  holdDataNote: string;
};
