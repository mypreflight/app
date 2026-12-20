import type {
  AirportLayout,
  AirportMarker,
  LiveAirportAnchor,
  LiveMapBounds,
} from "~/features/live-map/model/liveMap.model";
import { groupRunwaysByPair } from "~/features/runway/model/calculation/runwayPairs.calculation";
import type { Coordinates } from "~/shared/models/coordinates";

// Half a kilometre or so around an airport we hold only a point for, so framing it still zooms in.
const POINT_MARGIN_DEGREES = 0.005;

function boundsOf(points: Coordinates[]): LiveMapBounds | null {
  if (points.length === 0) return null;

  const latitudes = points.map((point) => point.latitude);
  const longitudes = points.map((point) => point.longitude);

  return {
    south: Math.min(...latitudes),
    west: Math.min(...longitudes),
    north: Math.max(...latitudes),
    east: Math.max(...longitudes),
  };
}

// The airport's outline when we hold one, else everything its layout places, with a margin when that is a single
// place; nothing when the layout draws nothing, so the map is left where the visitor has it.
export function layoutBounds(layout: AirportLayout, marker: AirportMarker): LiveMapBounds | null {
  const outline = layout.airport?.shape ?? [];
  const placed = [
    ...layout.runways.map((runway) => runway.coordinates),
    ...layout.parkingPositions.flatMap(({ coordinates }) => (coordinates === null ? [] : [coordinates])),
    ...layout.gates.flatMap(({ coordinates }) => (coordinates === null ? [] : [coordinates])),
  ];
  const bounds = boundsOf(outline.length >= 3 ? outline : placed);

  if (bounds === null) return null;
  if (bounds.north > bounds.south && bounds.east > bounds.west) return bounds;

  const { latitude, longitude } = marker.location;

  return {
    south: latitude - POINT_MARGIN_DEGREES,
    west: longitude - POINT_MARGIN_DEGREES,
    north: latitude + POINT_MARGIN_DEGREES,
    east: longitude + POINT_MARGIN_DEGREES,
  };
}

// The card sits above this point, so with the layout shown it clears the airfield instead of covering it.
export function northAnchor(bounds: LiveMapBounds): LiveAirportAnchor {
  return { latitude: bounds.north, longitude: (bounds.west + bounds.east) / 2 };
}

function counted(count: number, one: string, many: string): string | null {
  if (count === 0) return null;

  return `${count.toLocaleString("en-GB")} ${count === 1 ? one : many}`;
}

export function layoutSummary(layout: AirportLayout): string[] {
  return [
    counted(groupRunwaysByPair(layout.runways).length, "runway", "runways"),
    counted(layout.terminals.length, "terminal", "terminals"),
    counted(layout.gates.length, "gate", "gates"),
    counted(layout.parkingPositions.length, "stand", "stands"),
  ].filter((part) => part !== null);
}
