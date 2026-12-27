import type { LatLngTuple } from "leaflet";
import type { EtopsRing, EtopsRingLabel } from "~/features/route/model/etopsRings.model";
import type { RouteFixMark } from "~/features/route/model/routeFixMarks.model";
import type { RouteProgress } from "~/features/route/model/routeProgress.model";

export type GlobeRouteScene = {
  route: LatLngTuple[];
  progress: RouteProgress;
  track: LatLngTuple[];
  rings: EtopsRing[];
  ringNames: EtopsRingLabel[];
  fixes: RouteFixMark[];
  selected: LatLngTuple | null;
};

export const FIX_LAYER = "briefing-fixes";

export const FIX_TARGET_LAYER = "briefing-fix-targets";
