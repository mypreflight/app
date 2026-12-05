import type { RouteEndpoints } from "~/features/route/model/filedRoute.model";
import { airportFixName, fixName } from "~/features/route/model/mapper/fixName.mapper";
import type { FixInsight } from "~/features/route/model/routeInsights.model";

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
