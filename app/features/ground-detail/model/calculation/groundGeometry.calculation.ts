import type { LatLngTuple } from "leaflet";
import type { GroundPosition } from "~/features/ground-detail/model/groundDetail.model";
import { distanceInMetres, initialBearing } from "~/shared/lib/greatCircle";

const COMPASS_POINTS = [
  "north",
  "north-east",
  "east",
  "south-east",
  "south",
  "south-west",
  "west",
  "north-west",
] as const;
const COMPASS_STEP_DEGREES = 360 / COMPASS_POINTS.length;
const UNMOVED_METRES = 0.1;

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function toLatLngs(line: GroundPosition[]): LatLngTuple[] {
  return line.map(([longitude, latitude]) => [latitude, longitude]);
}

export function toDots(lines: GroundPosition[][]): LatLngTuple[][] {
  return lines.flatMap((line) => toLatLngs(line).map((point) => [point, point]));
}

export function centreOf(lines: GroundPosition[][]): LatLngTuple {
  const positions = lines.flat();
  const longitudes = positions.map(([longitude]) => longitude);
  const latitudes = positions.map(([, latitude]) => latitude);

  return [
    (Math.min(...latitudes) + Math.max(...latitudes)) / 2,
    (Math.min(...longitudes) + Math.max(...longitudes)) / 2,
  ];
}

export function shiftLines(lines: GroundPosition[][], from: LatLngTuple, to: LatLngTuple): GroundPosition[][] {
  const north = to[0] - from[0];
  const east = to[1] - from[1];

  return lines.map((line) =>
    line.map(([longitude, latitude]): GroundPosition => [round6(longitude + east), round6(latitude + north)]),
  );
}

export function sameLines(a: GroundPosition[][], b: GroundPosition[][]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function lineLengthInMetres(line: GroundPosition[]): number {
  return line
    .slice(1)
    .reduce(
      (total, [longitude, latitude], index) =>
        total + distanceInMetres({ longitude: line[index][0], latitude: line[index][1] }, { longitude, latitude }),
      0,
    );
}

export function formatMetres(metres: number): string {
  return `${metres < 100 ? metres.toFixed(1) : Math.round(metres)} m`;
}

export function describeMove(imported: GroundPosition[][], lines: GroundPosition[][]): string | null {
  const [fromLatitude, fromLongitude] = centreOf(imported);
  const [toLatitude, toLongitude] = centreOf(lines);
  const metres = distanceInMetres(
    { latitude: fromLatitude, longitude: fromLongitude },
    { latitude: toLatitude, longitude: toLongitude },
  );

  if (metres < UNMOVED_METRES) {
    return null;
  }

  const bearing = initialBearing(fromLatitude, fromLongitude, toLatitude, toLongitude);
  const point = COMPASS_POINTS[Math.round(bearing / COMPASS_STEP_DEGREES) % COMPASS_POINTS.length];

  return `${formatMetres(metres)} ${point}`;
}
