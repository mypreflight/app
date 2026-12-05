import type { PlannedRouteFix } from "~/features/route/model";

const CRUISE_STAGE = "CRZ";

const STAGE_NAMES: Record<string, string> = {
  CLB: "Climb",
  CRZ: "Cruise",
  DES: "Descend",
  DSC: "Descend",
};

export function isCruiseFix(fix: PlannedRouteFix): boolean {
  return fix.stage.toUpperCase() === CRUISE_STAGE;
}

export function cruiseFixes(fixes: PlannedRouteFix[]): PlannedRouteFix[] {
  return fixes.filter(isCruiseFix);
}

export function stageName(stage: string): string {
  return STAGE_NAMES[stage.toUpperCase()] ?? stage;
}
