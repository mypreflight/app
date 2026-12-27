import type { LatLngTuple } from "leaflet";
import { sphericalSpread, toRadians } from "~/shared/lib/greatCircle";
import { type MapCameraView, toLeafletZoom } from "~/shared/lib/mapCameraView";

const WORLD_PX = 512;

/** The part of the map's shorter side the points may take, so their names stay inside. */
const FILLED = 0.8;

const CLOSEST_ZOOM = 6;

/** The view that shows all the points on a map of that size, such as an ocean crossing and its diversion airports. */
export function viewAround(points: LatLngTuple[], width: number, height: number): MapCameraView | null {
  const spread = sphericalSpread(points);
  if (spread === null || width === 0 || height === 0) {
    return null;
  }

  const pixelsPerRadian = (Math.min(width, height) * FILLED) / (2 * Math.max(spread.angularRadius, 0.01));
  const worldPixels = pixelsPerRadian * 2 * Math.PI * Math.cos(toRadians(spread.centre[0]));

  return {
    center: spread.centre,
    zoom: Math.min(CLOSEST_ZOOM, toLeafletZoom(Math.log2(worldPixels / WORLD_PX))),
  };
}
