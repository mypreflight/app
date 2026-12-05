import type { PlannedRouteFix } from "~/features/route/model/route.model";

export type FixInsight = {
  fix: PlannedRouteFix;
  cumulativeDistanceNm: number | null;
  stepClimbToFeet: number | null;
};

export type RouteSummary = {
  totalDistanceNm: number | null;
  totalElapsedSeconds: number | null;
  tripFuelKg: number | null;
  cruiseLevelsFeet: number[];
};
