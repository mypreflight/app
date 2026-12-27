import type { AirportWeatherReport } from "~/features/airport/model/airport.model";
import { atisLetter } from "~/features/airport/model/mapper/atis.mapper";
import { atisApproach } from "~/features/airport/model/mapper/atisApproach.mapper";
import type { AirportGround } from "~/features/airport-map/hooks/useAirportGround";
import type { AnnouncedApproach, PlannedArrival, PlannedLanding } from "~/features/flight/model/plannedApproach.model";
import { type RouteEndpoints, RouteProcedure } from "~/features/route/model/filedRoute.model";
import { filedProcedure, parseFiledRoute } from "~/features/route/model/mapper/filedRoute.mapper";
import type { PlannedRoute } from "~/features/route/model/route.model";
import { runwayCourse } from "~/features/runway/model/mapper/runwayCourse.mapper";

export function plannedArrival(route: PlannedRoute, { departure, destination }: RouteEndpoints): PlannedArrival | null {
  const star = filedProcedure(parseFiledRoute(route, departure, destination), RouteProcedure.Star);

  if (star === null) {
    return null;
  }

  const first = route.fixes.findIndex(({ viaAirway }) => viaAirway === star);

  return { star, from: route.fixes[first - 1]?.ident ?? null };
}

function announcedApproach(atis: AirportWeatherReport[], designator: string): AnnouncedApproach | null {
  for (const { content } of atis) {
    const name = atisApproach(content, designator);
    if (name !== null) {
      return { name, atisLetter: atisLetter(content) };
    }
  }

  return null;
}

export function plannedLanding(
  ground: AirportGround,
  runwayId: string | null,
  atis: AirportWeatherReport[],
): PlannedLanding | null {
  const runway = ground.records.runways.find(({ id }) => id === runwayId);

  if (runway === undefined) {
    return null;
  }

  const localizer = ground.map?.navaids.find(
    (navaid) => navaid.kind === "localizer" && navaid.runway === runway.designator,
  );

  return {
    runway: runway.designator,
    course: runwayCourse(runway),
    announced: announcedApproach(atis, runway.designator),
    ils: localizer === undefined ? null : { code: localizer.code, frequency: localizer.frequency },
  };
}
