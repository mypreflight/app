import type { RouteFixMark } from "~/features/route/model/routeFixMarks.model";

export function fixLabelClassName(mark: RouteFixMark): string {
  return mark.etops ? "map-fix-label map-fix-label--etops" : "map-fix-label";
}
