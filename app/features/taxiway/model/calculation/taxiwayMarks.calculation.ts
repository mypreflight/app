import type { LatLngTuple } from "leaflet";
import type { RunwayStrip } from "~/features/taxiway/model/calculation/taxiwayLabels.calculation";
import type { HoldingPoint, Taxiway } from "~/features/taxiway/model/taxiway.model";

const METERS_PER_DEGREE = 111_195;
const LIMIT_SEPARATOR = " \u2194 ";
const ARROW_LENGTH_M = 13;
const ARROW_MIN_PX = 13;
const ARROW_HALF_WIDTH_SHARE = 0.36;
const ARROW_NOTCH_SHARE = 0.22;
const ARROW_CANDIDATE_STEP_M = 12;
const ARROW_SPACING_M = 110;
const ARROW_SPACING_PX = 130;
const CLEAR_OF_STOP_M = 22;
const CLEAR_OF_RUNWAY_M = 12;
const CROSS_LENGTH_M = 7;
const CROSS_MIN_PX = 4;
const CROSS_SPACING_M = 60;
const CROSS_SPACING_PX = 55;

type Point = [number, number];
type Spot = { at: Point; along: Point };
type Plane = { toPoint: (position: LatLngTuple) => Point; toPosition: (point: Point) => LatLngTuple };

export type PlateText = {
  ref: string;
  limit: string | null;
};

export function withWingspanLimits(taxiways: Taxiway[]): Taxiway[] {
  return taxiways.map((taxiway) =>
    taxiway.ref === null || taxiway.maxSpan === undefined
      ? taxiway
      : { ...taxiway, ref: `${taxiway.ref}${LIMIT_SEPARATOR}${taxiway.maxSpan} m` },
  );
}

export function plateText(label: string): PlateText {
  const [ref, limit] = label.split(LIMIT_SEPARATOR);
  return { ref, limit: limit ?? null };
}

function planeAt([latitude, longitude]: LatLngTuple): Plane {
  const eastward = METERS_PER_DEGREE * Math.cos((latitude * Math.PI) / 180);
  return {
    toPoint: ([lat, lng]) => [(lng - longitude) * eastward, (lat - latitude) * METERS_PER_DEGREE],
    toPosition: ([x, y]) => [latitude + y / METERS_PER_DEGREE, longitude + x / eastward],
  };
}

function spotsAlong(points: Point[], spacing: number): Spot[] {
  const steps = points.slice(1).map((to, index) => {
    const from = points[index];
    return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
  });
  const total = steps.reduce((sum, { length }) => sum + length, 0);
  const count = Math.max(1, Math.round(total / spacing));
  return Array.from({ length: count }, (_, index) => (total * (index + 0.5)) / count).flatMap((target): Spot[] => {
    let passed = 0;
    for (const { from, to, length } of steps) {
      if (length > 0 && passed + length >= target) {
        const along: Point = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
        const rest = target - passed;
        return [{ at: [from[0] + along[0] * rest, from[1] + along[1] * rest], along }];
      }
      passed += length;
    }
    return [];
  });
}

function lengthOf(points: Point[]): number {
  return points
    .slice(1)
    .reduce((sum, to, index) => sum + Math.hypot(to[0] - points[index][0], to[1] - points[index][1]), 0);
}

function distanceToSegment([x, y]: Point, from: Point, to: Point): number {
  const [east, north] = [to[0] - from[0], to[1] - from[1]];
  const share = ((x - from[0]) * east + (y - from[1]) * north) / (east * east + north * north || 1);
  const along = Math.max(0, Math.min(1, share));
  return Math.hypot(x - from[0] - east * along, y - from[1] - north * along);
}

function spacedApart(spots: Spot[], spacing: number): Spot[] {
  const middle = Math.floor(spots.length / 2);
  const kept: Spot[] = [];
  for (const spot of [...spots.slice(middle), ...spots.slice(0, middle).reverse()]) {
    if (kept.every(({ at }) => Math.hypot(at[0] - spot.at[0], at[1] - spot.at[1]) >= spacing)) kept.push(spot);
  }
  return kept;
}

export function onewayArrows(
  taxiways: Taxiway[],
  holdingPoints: HoldingPoint[],
  runways: RunwayStrip[],
  scale: number,
): LatLngTuple[][] {
  if (taxiways.length === 0) return [];
  const { toPoint, toPosition } = planeAt(taxiways[0].path[0]);
  const size = Math.max(ARROW_LENGTH_M, ARROW_MIN_PX * scale);
  const stops = holdingPoints.map(({ position }) => toPoint(position));
  const strips = runways.map(({ from, to, width }) => ({ from: toPoint(from), to: toPoint(to), half: width / 2 }));
  return taxiways.flatMap(({ path }) => {
    const points = path.map(toPoint);
    if (lengthOf(points) < size * 3) return [];
    const spacing = Math.max(ARROW_SPACING_M, ARROW_SPACING_PX * scale);
    const isClear = ({ at }: Spot) =>
      stops.every((stop) => Math.hypot(stop[0] - at[0], stop[1] - at[1]) > CLEAR_OF_STOP_M + size / 2) &&
      strips.every(({ from, to, half }) => distanceToSegment(at, from, to) > half + CLEAR_OF_RUNWAY_M);
    return spacedApart(spotsAlong(points, ARROW_CANDIDATE_STEP_M).filter(isClear), spacing).map(
      ({ at: [x, y], along: [east, north] }) => {
        const at = (along: number, across: number): Point => [
          x + (east * along - north * across) * size,
          y + (north * along + east * across) * size,
        ];
        return [
          at(0.5, 0),
          at(-0.5, ARROW_HALF_WIDTH_SHARE),
          at(ARROW_NOTCH_SHARE - 0.5, 0),
          at(-0.5, -ARROW_HALF_WIDTH_SHARE),
        ].map(toPosition);
      },
    );
  });
}

export function disusedCrosses(taxiways: Taxiway[], scale: number): LatLngTuple[][] {
  if (taxiways.length === 0) return [];
  const { toPoint, toPosition } = planeAt(taxiways[0].path[0]);
  const reach = Math.max(CROSS_LENGTH_M, CROSS_MIN_PX * scale) * Math.SQRT1_2;
  return taxiways.flatMap(({ path }) =>
    spotsAlong(path.map(toPoint), Math.max(CROSS_SPACING_M, CROSS_SPACING_PX * scale)).flatMap(
      ({ at: [x, y], along: [east, north] }) =>
        [1, -1].map((side) => {
          const [across, up] = [(east - north * side) * reach, (north + east * side) * reach];
          return [toPosition([x - across, y - up]), toPosition([x + across, y + up])];
        }),
    ),
  );
}
