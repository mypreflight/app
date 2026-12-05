import { translateEtopsPointKindShort } from "~/features/route/i18n";
import { isEqualTimePoint } from "~/features/route/model/calculation/fixName.calculation";
import { fixName, pseudoFixName } from "~/features/route/model/mapper/fixName.mapper";
import type { EtopsPoint } from "~/features/route/model/route.model";
import type { RouteFixMark } from "~/features/route/model/routeFixMarks.model";
import type { FixInsight } from "~/features/route/model/routeInsights.model";

function navlogMark({ fix }: FixInsight): RouteFixMark {
  return {
    key: `fix-${fix.ordinal}`,
    ordinal: fix.ordinal,
    name: fixName(fix.ident),
    etops: isEqualTimePoint(fix.ident),
    position: [fix.latitude, fix.longitude],
  };
}

function etopsMark(point: EtopsPoint): RouteFixMark {
  return {
    key: `etops-${point.kind}-${point.ordinal}`,
    ordinal: null,
    name: pseudoFixName(translateEtopsPointKindShort(point.kind)),
    etops: true,
    position: [point.position.latitude, point.position.longitude],
  };
}

export function routeFixMarks(insights: FixInsight[], points: EtopsPoint[]): RouteFixMark[] {
  return [...insights.map(navlogMark), ...points.map(etopsMark)];
}
