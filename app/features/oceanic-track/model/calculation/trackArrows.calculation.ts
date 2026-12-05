import type { LatLngTuple } from "leaflet";
import { ARROW_INTERVAL_NM } from "~/features/oceanic-track/model/trackArrows.model";
import type { GlobePoint } from "~/shared/lib/globeStyle";
import { distanceInNauticalMiles, initialBearing } from "~/shared/lib/greatCircle";

const GLYPH_HEADING = 90;

const RANKS = 4;

function rankOf(index: number): number {
  if (index % RANKS === 0) {
    return 0;
  }

  return index % 2 === 0 ? 1 : 2;
}

export function trackArrows(path: LatLngTuple[], properties: Record<string, string | number>): GlobePoint[] {
  const arrows: GlobePoint[] = [];
  let travelled = 0;
  let next = ARROW_INTERVAL_NM / 2;

  for (let index = 1; index < path.length; index++) {
    const from = path[index - 1];
    const to = path[index];
    const length = distanceInNauticalMiles(
      { latitude: from[0], longitude: from[1] },
      { latitude: to[0], longitude: to[1] },
    );

    while (length > 0 && travelled + length >= next) {
      const fraction = (next - travelled) / length;
      const position: LatLngTuple = [from[0] + (to[0] - from[0]) * fraction, from[1] + (to[1] - from[1]) * fraction];
      const heading = initialBearing(from[0], from[1], to[0], to[1]);

      arrows.push({
        position,
        properties: { ...properties, rotate: heading - GLYPH_HEADING, rank: rankOf(arrows.length) },
      });
      next += ARROW_INTERVAL_NM;
    }

    travelled += length;
  }

  return arrows;
}
