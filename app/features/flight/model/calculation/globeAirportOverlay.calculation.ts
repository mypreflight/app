import type { LatLngTuple } from "leaflet";
import type {
  GlobeAirportScene,
  GlobeRunwayDesignator,
  GlobeRunwayLength,
  GlobeRunwayMark,
} from "~/features/flight/model/globeAirportOverlay.model";
import { computeRunwayPlate } from "~/features/runway/model/calculation/runwayMarkings.calculation";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { runwayCourse } from "~/features/runway/model/mapper/runwayCourse.mapper";
import type { Point, Ring, Segment } from "~/features/runway/model/runwayMarkings.model";
import type { Terminal } from "~/features/terminal";
import { distanceInMetres, initialBearing } from "~/shared/lib/greatCircle";
import { roundedLatLngPolygon } from "~/shared/lib/roundedPolygon";
import type { Coordinates } from "~/shared/models/coordinates";

type RunwayGeometry = {
  surfaces: { ring: LatLngTuple[] }[];
  centerlines: Segment[];
  stripes: GlobeRunwayMark[];
  chevrons: GlobeRunwayMark[];
  designators: GlobeRunwayDesignator[];
  lengths: GlobeRunwayLength[];
};

const EQUATOR_M = 40075016.686;
const GLOBE_TILE_PX = 512;

function widthAtZoomZero(widthM: number, latitude: number): number {
  return (widthM * GLOBE_TILE_PX) / (EQUATOR_M * Math.cos((latitude * Math.PI) / 180));
}

function toMark(ring: Ring): GlobeRunwayMark {
  const latitude = ring[0][0];
  const sides = ring.map((point, index) =>
    distanceInMetres(toCoordinates(point), toCoordinates(ring[(index + 1) % ring.length])),
  );
  const narrowest = Math.min(...sides.filter((side) => side > 0.05));

  return { ring, narrowAtZoomZero: widthAtZoomZero(narrowest, latitude) };
}

function toCoordinates([latitude, longitude]: Point): Coordinates {
  return { latitude, longitude };
}

const TERMINAL_CORNER_FRACTION = 0.04;

export function globeZoom(leafletZoom: number): number {
  return leafletZoom - 1;
}

export function terminalRing(terminal: Terminal): LatLngTuple[] | null {
  if (!terminal.shape || terminal.shape.length < 3) return null;
  return roundedLatLngPolygon(terminal.shape, TERMINAL_CORNER_FRACTION);
}

export function runwayGeometry(scenes: GlobeAirportScene[]): RunwayGeometry {
  const geometry: RunwayGeometry = {
    surfaces: [],
    centerlines: [],
    stripes: [],
    chevrons: [],
    designators: [],
    lengths: [],
  };

  for (const scene of scenes) {
    for (const ribbon of computeRunwayRibbons(scene.runways)) {
      const [head, tail] = ribbon.centerline;
      const bearing = initialBearing(head[0], head[1], tail[0], tail[1]);
      const plate = computeRunwayPlate(ribbon);

      geometry.surfaces.push({ ring: ribbon.polygon });
      geometry.stripes.push(
        ...[...plate.thresholdBars, ...plate.touchdownBars, ...plate.aimingPoints, ...plate.displacedBars].map(toMark),
      );
      geometry.chevrons.push(...plate.chevrons.map(toMark));
      if (plate.paintedCenterline) geometry.centerlines.push(plate.paintedCenterline);
      geometry.lengths.push({
        key: ribbon.key,
        position: [(head[0] + tail[0]) / 2, (head[1] + tail[1]) / 2],
        bearing,
        length: ribbon.ends[0].length,
      });

      for (const threshold of plate.thresholds) {
        const endIndex = ribbon.ends.findIndex((end) => end.id === threshold.id);
        const runway = ribbon.ends[endIndex];
        if (runway === undefined) continue;
        geometry.designators.push({
          threshold,
          edge: endIndex === 0 ? head : tail,
          course: runwayCourse(runway),
        });
      }
    }
  }

  return geometry;
}
