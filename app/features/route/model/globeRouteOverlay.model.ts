import type { LatLngTuple } from "leaflet";
import type { EtopsRing } from "~/features/route/model/etopsRings.model";
import type { RouteFixMark } from "~/features/route/model/routeFixMarks.model";

export type GlobeRouteScene = {
  route: LatLngTuple[];
  track: LatLngTuple[];
  rings: EtopsRing[];
  fixes: RouteFixMark[];
  selected: LatLngTuple | null;
};

export const FIX_LAYER = "briefing-fixes";

export const FIX_TARGET_LAYER = "briefing-fix-targets";
