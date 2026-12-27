import type { RouteFixMark } from "~/features/route/model/routeFixMarks.model";

export function fixLabelClassName({ etops }: RouteFixMark, isWaiting = false): string {
  return ["map-fix-label", etops && "map-fix-label--etops", isWaiting && "map-fix-label--waiting"]
    .filter(Boolean)
    .join(" ");
}
