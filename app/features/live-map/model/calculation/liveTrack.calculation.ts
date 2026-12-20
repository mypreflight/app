import type { LatLngTuple } from "leaflet";
import type { FlightPathElement } from "~/features/flight";
import type { LiveFlight } from "~/features/live-map/model/liveMap.model";
import { unwrapAcrossAntimeridian } from "~/shared/lib/antimeridian";

const MILLISECONDS_PER_SECOND = 1000;

export type TrackPosition = [longitude: number, latitude: number];

export function liveTrackLine(
  path: FlightPathElement[],
  flight: LiveFlight | null,
  receivedAt: number,
): TrackPosition[] {
  if (flight === null) return [];

  const { latitude, longitude, ageSeconds } = flight.position;
  const positionAt = receivedAt - ageSeconds * MILLISECONDS_PER_SECOND;
  const flown: LatLngTuple[] = path
    .filter((point) => {
      const at = Date.parse(point.date);
      return Number.isNaN(at) || at <= positionAt;
    })
    .map((point) => [point.latitude, point.longitude]);
  const line = unwrapAcrossAntimeridian([...flown, [latitude, longitude]]);

  return line.length < 2 ? [] : line.map(([pointLatitude, pointLongitude]) => [pointLongitude, pointLatitude]);
}
