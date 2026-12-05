import { cruiseFixes, isCruiseFix } from "~/features/route/model/calculation/routeStages.calculation";
import type { EtopsPlan, PlannedRoute, PlannedRouteFix } from "~/features/route/model/route.model";
import type { FixInsight, RouteSummary } from "~/features/route/model/routeInsights.model";

function stepClimbTarget(fix: PlannedRouteFix, next: PlannedRouteFix | undefined): number | null {
  if (next === undefined || !isCruiseFix(fix) || !isCruiseFix(next)) {
    return null;
  }

  return next.altitude > fix.altitude ? next.altitude : null;
}

export function buildFixInsights(fixes: PlannedRouteFix[]): FixInsight[] {
  let cumulativeDistanceNm: number | null = 0;

  return fixes.map((fix, position) => {
    cumulativeDistanceNm =
      cumulativeDistanceNm === null || fix.distanceNm === null ? null : cumulativeDistanceNm + fix.distanceNm;

    return {
      fix,
      cumulativeDistanceNm,
      stepClimbToFeet: stepClimbTarget(fix, fixes[position + 1]),
    };
  });
}

function plannedTakeoffFuelKg(fix: PlannedRouteFix): number | null {
  const { plannedOnBoard, used } = fix.fuel;

  return plannedOnBoard === null || used === null ? null : plannedOnBoard + used;
}

export function actualBurnKg(fix: PlannedRouteFix, loadedTakeoffFuelKg: number | null): number | null {
  const actualOnBoard = fix.fuelReport?.actualOnBoard ?? null;
  const takeoffFuel = loadedTakeoffFuelKg ?? plannedTakeoffFuelKg(fix);

  return actualOnBoard === null || takeoffFuel === null ? null : takeoffFuel - actualOnBoard;
}

function cruiseLevelsFeet(fixes: PlannedRouteFix[]): number[] {
  const cruising = cruiseFixes(fixes);

  if (cruising.length === 0) {
    return fixes.length === 0 ? [] : [Math.max(...fixes.map((fix) => fix.altitude))];
  }

  return [...new Set(cruising.map((fix) => fix.altitude))];
}

export function summariseRoute(route: PlannedRoute): RouteSummary {
  const insights = buildFixInsights(route.fixes);
  const last = insights.at(-1) ?? null;
  const burns = route.fixes.map((fix) => fix.fuel.used).filter((used): used is number => used !== null);

  return {
    totalDistanceNm: last?.cumulativeDistanceNm ?? null,
    totalElapsedSeconds: last?.fix.elapsedSeconds ?? null,
    tripFuelKg: burns.length === 0 ? null : Math.max(...burns),
    cruiseLevelsFeet: cruiseLevelsFeet(route.fixes),
  };
}

export function hasEtopsContent(plan: EtopsPlan): boolean {
  return (
    plan.points.length > 0 || plan.airports.length > 0 || plan.ruleMinutes !== null || plan.thresholdMinutes !== null
  );
}
