import type { RouteEndpoints } from "~/features/route/lib/filedRoute";
import { airportFixName, fixName } from "~/features/route/lib/fixName";
import type { FixInsight } from "~/features/route/lib/routeInsights";

export function navLogFixNames(insights: FixInsight[], endpoints: RouteEndpoints | null): Map<number, string> {
  const names = new Map(insights.map(({ fix }) => [fix.ordinal, fixName(fix.ident)]));
  const first = insights.at(0)?.fix;
  const last = insights.at(-1)?.fix;

  if (endpoints === null) {
    return names;
  }

  if (first !== undefined && first.ident === endpoints.departure.icao) {
    names.set(first.ordinal, airportFixName(first.ident, endpoints.departure.runway));
  }

  if (last !== undefined && last !== first && last.ident === endpoints.destination.icao) {
    names.set(last.ordinal, airportFixName(last.ident, endpoints.destination.runway));
  }

  return names;
}
