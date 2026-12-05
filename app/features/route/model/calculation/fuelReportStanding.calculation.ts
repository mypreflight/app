import type { FuelReportStanding } from "~/features/route/model/fuelReportStanding.model";
import type { PlannedRouteFix } from "~/features/route/model/route.model";

export function fuelReportStanding(fix: PlannedRouteFix): FuelReportStanding {
  const actualOnBoard = fix.fuelReport?.actualOnBoard ?? null;
  const { plannedOnBoard, minimumOnBoard } = fix.fuel;

  if (actualOnBoard === null) {
    return "neutral";
  }

  if (minimumOnBoard !== null && actualOnBoard < minimumOnBoard) {
    return "belowMinimum";
  }

  if (plannedOnBoard === null || actualOnBoard === plannedOnBoard) {
    return "neutral";
  }

  return actualOnBoard < plannedOnBoard ? "belowPlan" : "abovePlan";
}
