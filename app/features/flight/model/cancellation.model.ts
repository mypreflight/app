import type { FlightStatus } from "~/features/flight/model/flight.model";

export enum FlightCancellationReason {
  SimulatorCrashed = "simulator_crashed",
  WrongPlanImported = "wrong_plan_imported",
  PlanNeedsChanges = "plan_needs_changes",
  ChangeOfPlans = "change_of_plans",
  Weather = "weather",
  AircraftProblem = "aircraft_problem",
  MyPreflightProblem = "mypreflight_problem",
  TryingOut = "trying_out",
  Other = "other",
  NotBoardedWithin24Hours = "not_boarded_within_24_hours",
  LeftUnfinished = "left_unfinished",
}

export const STATED_CANCELLATION_REASONS = [
  FlightCancellationReason.SimulatorCrashed,
  FlightCancellationReason.WrongPlanImported,
  FlightCancellationReason.PlanNeedsChanges,
  FlightCancellationReason.ChangeOfPlans,
  FlightCancellationReason.Weather,
  FlightCancellationReason.AircraftProblem,
  FlightCancellationReason.MyPreflightProblem,
  FlightCancellationReason.TryingOut,
  FlightCancellationReason.Other,
] as const;

export type StatedCancellationReason = (typeof STATED_CANCELLATION_REASONS)[number];

export const CANCELLATION_NOTE_MAX_LENGTH = 280;

export enum FlightCanceller {
  Pilot = "pilot",
  Operations = "operations",
  System = "system",
}

export enum CancelledLegChoice {
  FlyAgain = "fly_again",
  Drop = "drop",
}

export type FlightCancellation = {
  reason: FlightCancellationReason;
  note: string | null;
  statusAtCancellation: FlightStatus;
  cancelledBy: FlightCanceller;
  cancelledAt: Date;
  replacementFlightId: string | null;
};
