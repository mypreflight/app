import type { LatLngTuple } from "leaflet";
import type { FlightPathElement } from "~/features/flight";
import type { LiveFlight } from "~/features/live-map/model/liveMap.model";
import { unwrapAcrossAntimeridian } from "~/shared/lib/antimeridian";

const SAME_POSITION_DEGREES = 1e-6;

export type TrackPosition = [longitude: number, latitude: number];

function isAt(point: FlightPathElement, latitude: number, longitude: number): boolean {
  return (
    Math.abs(point.latitude - latitude) < SAME_POSITION_DEGREES &&
    Math.abs(point.longitude - longitude) < SAME_POSITION_DEGREES
  );
}

// The track and the feed are read at different moments, so the track may end short of the aircraft or past it.
// It is cut at the last report at the feed's position, else the position is added, so the line always meets the
// glyph. Report times come from the sim PC's clock, so they are never compared with this one.
export function liveTrackLine(path: FlightPathElement[], flight: LiveFlight | null): TrackPosition[] {
  if (flight === null) return [];

  const { latitude, longitude } = flight.position;
  const end = path.findLastIndex((point) => isAt(point, latitude, longitude));
  const flown: LatLngTuple[] = (end === -1 ? path : path.slice(0, end)).map((point) => [
    point.latitude,
    point.longitude,
  ]);
  const line = unwrapAcrossAntimeridian([...flown, [latitude, longitude]]);

  return line.length < 2 ? [] : line.map(([pointLatitude, pointLongitude]) => [pointLongitude, pointLatitude]);
}
