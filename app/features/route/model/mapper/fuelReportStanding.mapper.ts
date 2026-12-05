import { fuelReportStanding } from "~/features/route/model/calculation/fuelReportStanding.calculation";
import type { FuelReportStanding } from "~/features/route/model/fuelReportStanding.model";
import type { PlannedRouteFix } from "~/features/route/model/route.model";

const TONE: Record<FuelReportStanding, string> = {
  belowMinimum: "font-semibold text-red-700 dark:text-red-400",
  belowPlan: "text-amber-800 dark:text-amber-100",
  abovePlan: "text-green-800 dark:text-green-300",
  neutral: "",
};

export function fuelReportTone(fix: PlannedRouteFix): string {
  return TONE[fuelReportStanding(fix)];
}
