import type { LatLngTuple } from "leaflet";
import type { Airport } from "~/features/airport";
import { distanceInNauticalMiles } from "~/shared/lib/greatCircle";

const CHART_FROM_ZOOM = 11;
const NEAR_AIRPORT_NM = 12;

export function airportInView(
  airports: Airport[],
  center: LatLngTuple,
  zoom: number,
  fromZoom = CHART_FROM_ZOOM,
): Airport | null {
  if (zoom < fromZoom) {
    return null;
  }

  return (
    airports
      .map((airport) => ({
        airport,
        distance: distanceInNauticalMiles({ latitude: center[0], longitude: center[1] }, airport.location),
      }))
      .filter(({ distance }) => distance <= NEAR_AIRPORT_NM)
      .sort((a, b) => a.distance - b.distance)
      .at(0)?.airport ?? null
  );
}
