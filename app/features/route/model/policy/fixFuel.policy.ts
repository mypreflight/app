import type { PlannedRouteFix } from "~/features/route/model/route.model";

export function canEditFixFuel(fix: PlannedRouteFix, next: PlannedRouteFix | null): boolean {
  return fix.ordinal === next?.ordinal || fix.fuelReport !== null;
}
