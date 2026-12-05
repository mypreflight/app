import type { LatLngTuple } from "leaflet";
import type { Airport } from "~/features/airport/model/airport.model";
import { etopsRings } from "~/features/route/model/calculation/etopsRings.calculation";
import { routeFixMarks } from "~/features/route/model/calculation/routeFixMarks.calculation";
import { flownTrack, routeLine, trackLine } from "~/features/route/model/calculation/routeGeometry.calculation";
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
};

export function globeRouteScene({
  briefing,
  airports,
  insights,
  runways,
  selectedOrdinal,
}: SceneInput): GlobeRouteScene {
  const plan = briefing.etops;
  const selected = insights.find((insight) => insight.fix.ordinal === selectedOrdinal) ?? null;

  return {
    route: routeLine(briefing, runways),
    track: trackLine(flownTrack(briefing)),
    rings: etopsRings(plan, airports),
    fixes: routeFixMarks(insights, plan?.points ?? []),
    selected: selected === null ? null : [selected.fix.latitude, selected.fix.longitude],
  };
}

export function globeRouteFrame(scene: GlobeRouteScene): LatLngTuple[] {
  return [...scene.route, ...scene.fixes.map((fix) => fix.position)];
}
