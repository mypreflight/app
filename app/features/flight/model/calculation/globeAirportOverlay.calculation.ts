import type { LatLngTuple } from "leaflet";
import type {
  GlobeAirportScene,
  GlobeApproach,
  GlobeRunwayDesignator,
} from "~/features/flight/model/globeAirportOverlay.model";
import {
  computeApproachPath,
  computeRunwayPlate,
} from "~/features/runway/model/calculation/runwayMarkings.calculation";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";
import type { Ring, RunwayThreshold, Segment } from "~/features/runway/model/runwayMarkings.model";
import type { Terminal } from "~/features/terminal";
import { initialBearing } from "~/shared/lib/greatCircle";
import { roundedLatLngPolygon } from "~/shared/lib/roundedPolygon";

type RunwayGeometry = {
  surfaces: { ring: LatLngTuple[]; active: boolean }[];
  centerlines: Segment[];
  markings: Ring[];
  bands: Ring[];
  approaches: GlobeApproach[];
  designators: GlobeRunwayDesignator[];
};

const APPROACH_DISTANCE_NM = 10;

const TERMINAL_CORNER_FRACTION = 0.04;

export function globeZoom(leafletZoom: number): number {
  return leafletZoom - 1;
}

export function terminalRing(terminal: Terminal): LatLngTuple[] | null {
  if (!terminal.shape || terminal.shape.length < 3) return null;
  return roundedLatLngPolygon(terminal.shape, TERMINAL_CORNER_FRACTION);
}

function pathThresholds(
  thresholds: RunwayThreshold[],
  [head, tail]: [[number, number], [number, number]],
  { assignedRunwayId, assignedRunwayUse }: GlobeAirportScene,
): RunwayThreshold[] {
  if (assignedRunwayUse === "arrival") {
    return thresholds.filter((threshold) => threshold.id === assignedRunwayId);
  }

  if (assignedRunwayUse === "departure") {
    const farEnds = thresholds.filter((threshold) => threshold.id !== assignedRunwayId);
    if (farEnds.length > 0) return farEnds;

    const outbound = initialBearing(head[0], head[1], tail[0], tail[1]);
    return [
      {
        id: `${assignedRunwayId}-departure`,
        designator: "",
        position: tail,
        designatorPosition: tail,
        inbound: (outbound + 180) % 360,
        outbound,
      },
    ];
  }

  return thresholds;
}

export function runwayGeometry(scenes: GlobeAirportScene[]): RunwayGeometry {
  const geometry: RunwayGeometry = {
    surfaces: [],
    centerlines: [],
    markings: [],
    bands: [],
    approaches: [],
    designators: [],
  };

  for (const scene of scenes) {
    for (const ribbon of computeRunwayRibbons(scene.runways)) {
      const active = ribbon.ends.some((end) => end.id === scene.assignedRunwayId);
      const [head, tail] = ribbon.centerline;
      const bearing = initialBearing(head[0], head[1], tail[0], tail[1]);
      const plate = computeRunwayPlate(ribbon);

      geometry.surfaces.push({ ring: ribbon.polygon, active });
      geometry.markings.push(...plate.markings);
      geometry.bands.push(...plate.thresholdBands);
      if (plate.paintedCenterline) geometry.centerlines.push(plate.paintedCenterline);

      for (const threshold of plate.thresholds) {
        geometry.designators.push({
          threshold,
          active: threshold.id === scene.assignedRunwayId,
          onActiveRunway: active,
          bearing,
        });
      }

      if (active) {
        for (const threshold of pathThresholds(plate.thresholds, ribbon.centerline, scene)) {
          geometry.approaches.push({ ...computeApproachPath(threshold, APPROACH_DISTANCE_NM), bearing });
        }
      }
    }
  }

  return geometry;
}
