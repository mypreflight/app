import type { LatLngTuple } from "leaflet";
import type { Airport } from "~/features/airport/model/airport.model";
import { etopsRings } from "~/features/route/model/calculation/etopsRings.calculation";
import { ringLabels } from "~/features/route/model/calculation/ringArcs.calculation";
import { routeFixMarks } from "~/features/route/model/calculation/routeFixMarks.calculation";
import {
  flownTrack,
  routeLine,
  routeProgress,
  trackLine,
} from "~/features/route/model/calculation/routeGeometry.calculation";
import type { GlobeRouteScene } from "~/features/route/model/globeRouteOverlay.model";
import type { EtopsBriefing } from "~/features/route/model/route.model";
import type { FixInsight } from "~/features/route/model/routeInsights.model";
import type { AssignedRunways } from "~/features/runway/hooks/useAssignedRunways";

type SceneInput = {
  briefing: EtopsBriefing;
  airports: Map<string, Airport>;
  insights: FixInsight[];
  runways: AssignedRunways;
  selectedOrdinal: number | null;
  /** Where the aircraft is while the flight is in the air. */
  aircraft?: LatLngTuple | null;
};

export function globeRouteScene({
  briefing,
  airports,
  insights,
  runways,
  selectedOrdinal,
  aircraft = null,
}: SceneInput): GlobeRouteScene {
  const plan = briefing.etops;
  const selected = insights.find((insight) => insight.fix.ordinal === selectedOrdinal) ?? null;

  const route = routeLine(briefing, runways);
  const rings = etopsRings(plan, airports);
  const ringNames = ringLabels(rings, route);

  return {
    route,
    progress: routeProgress(route, aircraft),
    track: trackLine(flownTrack(briefing)),
    rings,
    ringNames,
    fixes: routeFixMarks(insights, plan, rings, ringNames, aircraft),
    selected: selected === null ? null : [selected.fix.latitude, selected.fix.longitude],
  };
}

export function globeRouteFrame(scene: GlobeRouteScene): LatLngTuple[] {
  return [...scene.route, ...scene.fixes.map((fix) => fix.position)];
}
