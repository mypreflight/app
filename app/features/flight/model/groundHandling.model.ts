import type { GroundHandlings } from "~/features/flight/model/flight.model";

export const GROUND_HANDLING_STALE_AFTER_MS = 60_000;

export const GROUND_HANDLING_CLOCK_TICK_MS = 15_000;

export const NO_GROUND_HANDLING: GroundHandlings = {};

export type PerformingProgress = { kind: "estimate"; at: Date } | { kind: "estimating" } | { kind: "finishingUp" };

export type GroundHandlingProgress =
  | PerformingProgress
  | { kind: "requested" }
  | { kind: "stale"; lastSeenAt: Date }
  | { kind: "completed"; at: Date }
  | { kind: "bypassed"; lastSeenAt: Date };
