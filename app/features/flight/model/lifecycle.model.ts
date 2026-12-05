import type { TimeProvenance } from "~/features/flight/model/blockEvents.model";

export enum LifecycleStage {
  CheckIn = "check_in",
  Boarding = "boarding",
  TaxiOut = "taxi_out",
  Cruise = "cruise",
  TaxiIn = "taxi_in",
  Offboarding = "offboarding",
}

export type LifecycleProgress = "done" | "current" | "upcoming";

export type LifecycleValue =
  | { kind: "time"; at: Date; provenance: TimeProvenance }
  | { kind: "duration"; minutes: number; provenance: TimeProvenance };

export type LifecycleSpan = {
  from: Date;
  to: Date;
};

export type LifecycleStep = {
  stage: LifecycleStage;
  progress: LifecycleProgress;
  value: LifecycleValue | null;
  span: LifecycleSpan | null;
};
