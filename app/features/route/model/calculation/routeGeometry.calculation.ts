import type { LatLngTuple } from "leaflet";
import { type EtopsBriefing, OceanicRouting, type OceanicTrack } from "~/features/route/model/route.model";
import type { RouteProgress } from "~/features/route/model/routeProgress.model";
import type { AssignedRunways } from "~/features/runway/hooks/useAssignedRunways";
import type { Runway } from "~/features/runway/model/runway.model";
import { distanceInNauticalMiles, greatCirclePath } from "~/shared/lib/greatCircle";

export function flownTrack(briefing: EtopsBriefing): OceanicTrack | null {
  const { routing, trackId, tracks } = briefing.oceanicCrossing;

  if (routing === OceanicRouting.Random || trackId === null) {
    return null;
  }

  return tracks.find((track) => track.identifier === trackId) ?? null;
}

function threshold(runway: Runway | null): LatLngTuple | null {
  return runway === null ? null : [runway.coordinates.latitude, runway.coordinates.longitude];
}

export function routeLine(briefing: EtopsBriefing, runways: AssignedRunways): LatLngTuple[] {
  const fixes = briefing.route.fixes.map((fix): LatLngTuple => [fix.latitude, fix.longitude]);
  const start = threshold(runways.departure);
  const end = threshold(runways.arrival);

  return greatCirclePath(
    fixes.map((position, index) => {
      if (index === 0 && start !== null) {
        return start;
      }

      if (index === fixes.length - 1 && end !== null) {
        return end;
      }

      return position;
    }),
  );
}

export function trackLine(track: OceanicTrack | null): LatLngTuple[] {
  return greatCirclePath((track?.fixes ?? []).map((fix): LatLngTuple => [fix.latitude, fix.longitude]));
}

/** Cuts the route where the aircraft is, so what is still to fly stands out from what lies behind. */
export function routeProgress(route: LatLngTuple[], aircraft: LatLngTuple | null): RouteProgress {
  if (aircraft === null || route.length < 2) {
    return { passed: [], ahead: route };
  }

  const [latitude, longitude] = aircraft;
  const distances = route.map(([toLatitude, toLongitude]) =>
    distanceInNauticalMiles({ latitude, longitude }, { latitude: toLatitude, longitude: toLongitude }),
  );
  const nearest = distances.indexOf(Math.min(...distances));

  return { passed: route.slice(0, nearest + 1), ahead: route.slice(nearest) };
}
