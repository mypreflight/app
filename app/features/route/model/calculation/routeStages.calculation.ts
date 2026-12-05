import type { PlannedRouteFix } from "~/features/route/model/route.model";

const CRUISE_STAGE = "CRZ";

export function isCruiseFix(fix: PlannedRouteFix): boolean {
  return fix.stage.toUpperCase() === CRUISE_STAGE;
}

export function cruiseFixes(fixes: PlannedRouteFix[]): PlannedRouteFix[] {
  return fixes.filter(isCruiseFix);
}
