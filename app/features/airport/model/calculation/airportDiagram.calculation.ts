import {
  type AirportDiagramLayers,
  DIAGRAM_FRAMES,
  type DiagramAirport,
  type DiagramFrame,
  type DiagramRunway,
  type DiagramSize,
} from "~/features/airport/model/airportDiagram.model";
import { reciprocalDesignator } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { SurfaceType } from "~/features/runway/model/runway.model";
import { type Point2D, roundedPolygonPath } from "~/shared/lib/roundedPolygon";
import type { Coordinates } from "~/shared/models/coordinates";

const METRES_PER_DEGREE_LATITUDE = 110_574;
const METRES_PER_DEGREE_LONGITUDE = 111_320;
const FULL_WIDTH_RUNWAY_M = 60;
const UNKNOWN_RUNWAY_WIDTH_M = 45;
const MIN_OUTLINE_POINTS = 3;

const BAR_INSET_M = 6;
const BAR_END_M = 36;
const BAR_EDGE_MARGIN_M = 6;
const BAR_SPAN_SHARE = 0.6;
const THINNEST_STRIPE_PX = 0.6;
const THINNEST_BAR_PX = 0.55;
const BARS_WITHIN_RUNWAY_SHARE = 0.42;

const DISPLACED_BAR_HALF_M = 0.9;
const CHEVRON_MIN_RUNWAY_PX = 4;
const CHEVRON_LENGTH_M = 40;
const CHEVRON_SPACING_M = 90;
const CHEVRON_MAX_COUNT = 4;
const CHEVRON_ARM_SHARE = 0.35;

const AIMING_POINT_MIN_RUNWAY_M = 1200;
const AIMING_POINT_FROM_M = 400;
const AIMING_POINT_TO_M = 450;
const AIMING_POINT_INNER_M = 7;
const AIMING_POINT_OUTER_M = 15;
const AIMING_POINT_MIN_WIDTH_M = 8;
const THINNEST_AIMING_POINT_PX = 0.6;
const AIMING_POINT_WITHIN_RUNWAY_SHARE = 0.3;

const CENTRELINE_MIN_RUNWAY_PX = 3.4;
const CENTRELINE_CLEARANCE_M = 54;
const CENTRELINE_AFTER_BARS_M = 12;
const SHORTEST_CENTRELINE_PX = 4;
const SHORTEST_CENTRELINE_PIECE = 0.02;

const UNPAVED_SURFACES = new Set([SurfaceType.Grass, SurfaceType.Gravel]);

type Vector = Point2D;

type StripEnd = {
  coordinates: Coordinates;
  displace: number;
};

type RunwayStrip = {
  first: StripEnd;
  second: StripEnd;
  width: number;
  length: number;
  surface: SurfaceType;
};

type Projection = {
  toScreen: (coordinates: Coordinates) => Point2D;
  pixelsPerMetre: number;
};

type ScreenStrip = RunwayStrip & {
  start: Point2D;
  end: Point2D;
  along: Vector;
  screenLength: number;
  drawnWidth: number;
  markingScale: number;
  quad: Point2D[];
};

type EndMarkings = {
  bars: string;
  bands: string;
  marks: string;
  chevrons: string;
  displacedPx: number;
};

type Segment = [Point2D, Point2D];

class RunwayFrame {
  private readonly across: Vector;

  constructor(
    private readonly origin: Point2D,
    private readonly along: Vector,
  ) {
    this.across = { x: -along.y, y: along.x };
  }

  point(along: number, across: number): Point2D {
    return {
      x: this.origin.x + along * this.along.x + across * this.across.x,
      y: this.origin.y + along * this.along.y + across * this.across.y,
    };
  }

  rect(alongFrom: number, alongTo: number, acrossFrom: number, acrossTo: number): string {
    return polygonPath([
      this.point(alongFrom, acrossFrom),
      this.point(alongTo, acrossFrom),
      this.point(alongTo, acrossTo),
      this.point(alongFrom, acrossTo),
    ]);
  }
}

function formatPoint(point: Point2D): string {
  return `${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
}

function polygonPath(points: Point2D[]): string {
  return `M${points.map(formatPoint).join("L")}Z`;
}

function linePath([from, to]: Segment): string {
  return `M${formatPoint(from)}L${formatPoint(to)}`;
}

function runwayWidth(runway: DiagramRunway): number {
  return runway.width > 0 ? runway.width : UNKNOWN_RUNWAY_WIDTH_M;
}

function farEnd(runway: DiagramRunway): StripEnd {
  const bearing = ((runway.trueHeading ?? runway.magneticHeading) * Math.PI) / 180;
  const { latitude, longitude } = runway.coordinates;

  return {
    coordinates: {
      latitude: latitude + (runway.length * Math.cos(bearing)) / METRES_PER_DEGREE_LATITUDE,
      longitude:
        longitude +
        (runway.length * Math.sin(bearing)) / (METRES_PER_DEGREE_LONGITUDE * Math.cos((latitude * Math.PI) / 180)),
    },
    displace: 0,
  };
}

function pairRunways(runways: DiagramRunway[]): RunwayStrip[] {
  const paired = new Set<string>();
  const strips: RunwayStrip[] = [];

  for (const runway of runways) {
    if (paired.has(runway.designator)) continue;

    const reciprocal = runways.find((other) => other.designator === reciprocalDesignator(runway.designator));
    paired.add(runway.designator);
    if (reciprocal) paired.add(reciprocal.designator);

    strips.push({
      first: { coordinates: runway.coordinates, displace: runway.displace ?? 0 },
      second: reciprocal ? { coordinates: reciprocal.coordinates, displace: reciprocal.displace ?? 0 } : farEnd(runway),
      width: runwayWidth(runway),
      length: runway.length,
      surface: runway.surfaceType,
    });
  }

  return strips;
}

function unwrapLongitude(longitude: number, reference: number): number {
  return longitude + 360 * Math.round((reference - longitude) / 360);
}

function project(points: Coordinates[], frame: DiagramFrame): Projection {
  const reference = points[0].longitude;
  const meanLatitude = points.reduce((sum, point) => sum + point.latitude, 0) / points.length;
  const longitudeScale = METRES_PER_DEGREE_LONGITUDE * Math.cos((meanLatitude * Math.PI) / 180);
  const toMetres = (point: Coordinates): Point2D => ({
    x: unwrapLongitude(point.longitude, reference) * longitudeScale,
    y: -point.latitude * METRES_PER_DEGREE_LATITUDE,
  });
  const metres = points.map(toMetres);
  const minX = Math.min(...metres.map((point) => point.x));
  const maxX = Math.max(...metres.map((point) => point.x));
  const minY = Math.min(...metres.map((point) => point.y));
  const maxY = Math.max(...metres.map((point) => point.y));
  const pixelsPerMetre = Math.min(
    (frame.width - 2 * frame.padding) / (maxX - minX || 1),
    (frame.height - 2 * frame.padding) / (maxY - minY || 1),
  );
  const offsetX = (frame.width - (maxX - minX) * pixelsPerMetre) / 2 - minX * pixelsPerMetre;
  const offsetY = (frame.height - (maxY - minY) * pixelsPerMetre) / 2 - minY * pixelsPerMetre;

  return {
    toScreen: (point) => {
      const { x, y } = toMetres(point);
      return { x: x * pixelsPerMetre + offsetX, y: y * pixelsPerMetre + offsetY };
    },
    pixelsPerMetre,
  };
}

function distanceToLine(point: Point2D, from: Point2D, to: Point2D): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1e-9;
  return Math.abs(dy * point.x - dx * point.y + to.x * from.y - to.y * from.x) / length;
}

function simplifyOpen(points: Point2D[], tolerance: number): Point2D[] {
  if (points.length < 3) return points;

  const first = points[0];
  const last = points[points.length - 1];
  let farthest = 0;
  let farthestIndex = 0;
  for (let index = 1; index < points.length - 1; index++) {
    const distance = distanceToLine(points[index], first, last);
    if (distance > farthest) {
      farthest = distance;
      farthestIndex = index;
    }
  }

  if (farthest <= tolerance) return [first, last];

  return [
    ...simplifyOpen(points.slice(0, farthestIndex + 1), tolerance).slice(0, -1),
    ...simplifyOpen(points.slice(farthestIndex), tolerance),
  ];
}

function simplifyRing(points: Point2D[], tolerance: number): Point2D[] {
  if (points.length < 4) return points;

  const [start] = points;
  const squaredDistance = (point: Point2D) => (point.x - start.x) ** 2 + (point.y - start.y) ** 2;
  const farthest = points.reduce(
    (best, point, index) => (squaredDistance(point) > squaredDistance(points[best]) ? index : best),
    0,
  );
  const simplified = [
    ...simplifyOpen(points.slice(0, farthest + 1), tolerance).slice(0, -1),
    ...simplifyOpen([...points.slice(farthest), start], tolerance).slice(0, -1),
  ];

  return simplified.length >= MIN_OUTLINE_POINTS ? simplified : points;
}

function toScreenStrip(strip: RunwayStrip, projection: Projection, frame: DiagramFrame): ScreenStrip {
  const start = projection.toScreen(strip.first.coordinates);
  const end = projection.toScreen(strip.second.coordinates);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const screenLength = Math.hypot(dx, dy) || 1e-9;
  const along = { x: dx / screenLength, y: dy / screenLength };
  const drawnWidth = Math.max(
    frame.runwayWidth * (0.55 + (0.45 * Math.min(strip.width, FULL_WIDTH_RUNWAY_M)) / FULL_WIDTH_RUNWAY_M),
    strip.width * projection.pixelsPerMetre,
  );
  const half = { x: -along.y * (drawnWidth / 2), y: along.x * (drawnWidth / 2) };

  return {
    ...strip,
    start,
    end,
    along,
    screenLength,
    drawnWidth,
    markingScale: drawnWidth / strip.width,
    quad: [
      { x: start.x + half.x, y: start.y + half.y },
      { x: end.x + half.x, y: end.y + half.y },
      { x: end.x - half.x, y: end.y - half.y },
      { x: start.x - half.x, y: start.y - half.y },
    ],
  };
}

function thresholdBarCount(width: number): number {
  if (width < 18) return 4;
  if (width < 23) return 6;
  if (width < 30) return 8;
  if (width < 45) return 12;
  return 16;
}

function endMarkings(strip: ScreenStrip, origin: Point2D, along: Vector, end: StripEnd, pixelsPerMetre: number) {
  const k = strip.markingScale;
  const width = strip.width;
  const displacedPx = end.displace * pixelsPerMetre;
  const pavement = new RunwayFrame(origin, along);
  const threshold = new RunwayFrame(pavement.point(displacedPx, 0), along);
  const markings: EndMarkings = { bars: "", bands: "", marks: "", chevrons: "", displacedPx };

  const span = Math.max(width - BAR_EDGE_MARGIN_M, width * BAR_SPAN_SHARE) * k;
  let perSide = thresholdBarCount(width) / 2;
  while (perSide > 1 && span / (perSide * 4 - 1) < THINNEST_STRIPE_PX) perSide -= 1;
  const pitch = span / (perSide * 4 - 1);
  const barFrom = BAR_INSET_M * k;
  const barTo = BAR_END_M * k;

  if (barTo > strip.screenLength * BARS_WITHIN_RUNWAY_SHARE) return markings;

  if (pitch >= THINNEST_BAR_PX) {
    for (let index = 0; index < perSide * 2; index++) {
      const centre = -span / 2 + pitch / 2 + index * pitch * 2;
      markings.bars += threshold.rect(barFrom, barTo, centre - pitch / 2, centre + pitch / 2);
    }
  }
  markings.bands += threshold.rect(barFrom, barTo, -span / 2, span / 2);

  if (displacedPx > 0 && strip.drawnWidth >= CHEVRON_MIN_RUNWAY_PX) {
    markings.marks += threshold.rect(
      -DISPLACED_BAR_HALF_M * k,
      DISPLACED_BAR_HALF_M * k,
      (-width / 2) * k,
      (width / 2) * k,
    );
    const usable = displacedPx - CHEVRON_LENGTH_M * k;
    const count = usable >= 0 ? Math.min(CHEVRON_MAX_COUNT, Math.floor(usable / (CHEVRON_SPACING_M * k)) + 1) : 0;
    const arm = width * CHEVRON_ARM_SHARE * k;
    for (let index = 0; index < count; index++) {
      const base = usable - index * CHEVRON_SPACING_M * k;
      const tip = pavement.point(base + CHEVRON_LENGTH_M * k, 0);
      for (const side of [1, -1]) {
        markings.chevrons += linePath([pavement.point(base, side * arm), tip]);
      }
    }
  }

  if (
    strip.length >= AIMING_POINT_MIN_RUNWAY_M &&
    AIMING_POINT_MIN_WIDTH_M * k >= THINNEST_AIMING_POINT_PX &&
    AIMING_POINT_TO_M * k < strip.screenLength * AIMING_POINT_WITHIN_RUNWAY_SHARE
  ) {
    markings.marks +=
      threshold.rect(
        AIMING_POINT_FROM_M * k,
        AIMING_POINT_TO_M * k,
        AIMING_POINT_INNER_M * k,
        AIMING_POINT_OUTER_M * k,
      ) +
      threshold.rect(
        AIMING_POINT_FROM_M * k,
        AIMING_POINT_TO_M * k,
        -AIMING_POINT_OUTER_M * k,
        -AIMING_POINT_INNER_M * k,
      );
  }

  return markings;
}

function centreline(strip: ScreenStrip, firstDisplacedPx: number, secondDisplacedPx: number): Segment | null {
  if (strip.drawnWidth < CENTRELINE_MIN_RUNWAY_PX) return null;

  const k = strip.markingScale;
  const clearance = Math.max(CENTRELINE_CLEARANCE_M * k, (BAR_END_M + CENTRELINE_AFTER_BARS_M) * k);
  const from = firstDisplacedPx + clearance;
  const to = strip.screenLength - secondDisplacedPx - clearance;
  if (to - from <= SHORTEST_CENTRELINE_PX) return null;

  const frame = new RunwayFrame(strip.start, strip.along);
  return [frame.point(from, 0), frame.point(to, 0)];
}

function outsideQuads([from, to]: Segment, quads: Point2D[][]): Segment[] {
  const direction = { x: to.x - from.x, y: to.y - from.y };
  let kept: [number, number][] = [[0, 1]];

  for (const quad of quads) {
    const centre = {
      x: quad.reduce((sum, point) => sum + point.x, 0) / quad.length,
      y: quad.reduce((sum, point) => sum + point.y, 0) / quad.length,
    };
    let enter = 0;
    let leave = 1;
    let crosses = true;

    for (let index = 0; index < quad.length; index++) {
      const a = quad[index];
      const b = quad[(index + 1) % quad.length];
      let normal = { x: -(b.y - a.y), y: b.x - a.x };
      if ((centre.x - a.x) * normal.x + (centre.y - a.y) * normal.y < 0) normal = { x: -normal.x, y: -normal.y };
      const offset = (from.x - a.x) * normal.x + (from.y - a.y) * normal.y;
      const rate = direction.x * normal.x + direction.y * normal.y;
      if (Math.abs(rate) < 1e-12) {
        if (offset < 0) {
          crosses = false;
          break;
        }
        continue;
      }
      const at = -offset / rate;
      if (rate > 0) enter = Math.max(enter, at);
      else leave = Math.min(leave, at);
    }

    if (!crosses || enter >= leave) continue;

    kept = kept.flatMap(([keptFrom, keptTo]): [number, number][] => {
      if (leave <= keptFrom || enter >= keptTo) return [[keptFrom, keptTo]];
      const pieces: [number, number][] = [];
      if (enter > keptFrom) pieces.push([keptFrom, enter]);
      if (leave < keptTo) pieces.push([leave, keptTo]);
      return pieces;
    });
  }

  const at = (fraction: number): Point2D => ({
    x: from.x + direction.x * fraction,
    y: from.y + direction.y * fraction,
  });

  return kept
    .filter(([keptFrom, keptTo]) => keptTo - keptFrom > SHORTEST_CENTRELINE_PIECE)
    .map(([keptFrom, keptTo]) => [at(keptFrom), at(keptTo)]);
}

function isLonger(other: ScreenStrip, otherIndex: number, strip: ScreenStrip, index: number): boolean {
  return other.length > strip.length || (other.length === strip.length && otherIndex > index);
}

export function airportDiagram({ shape, runways }: DiagramAirport, size: DiagramSize): AirportDiagramLayers | null {
  const frame = DIAGRAM_FRAMES[size];
  const outline = shape && shape.length >= MIN_OUTLINE_POINTS ? shape : [];
  const strips = pairRunways(runways);
  const points = [...outline, ...strips.flatMap((strip) => [strip.first.coordinates, strip.second.coordinates])];

  if (outline.length === 0 && strips.length === 0) return null;

  const projection = project(points, frame);
  const screenStrips = strips.map((strip) => toScreenStrip(strip, projection, frame));
  const layers: AirportDiagramLayers = {
    field:
      outline.length > 0
        ? roundedPolygonPath(simplifyRing(outline.map(projection.toScreen), frame.tolerance), frame.corner)
        : "",
    asphalt: "",
    concrete: "",
    unpaved: "",
    paint: "",
    chevrons: "",
    centrelines: "",
  };

  screenStrips.forEach((strip, index) => {
    const unpaved = UNPAVED_SURFACES.has(strip.surface);
    const path = polygonPath(strip.quad);
    if (unpaved) layers.unpaved += path;
    else if (strip.surface === SurfaceType.Concrete) layers.concrete += path;
    else layers.asphalt += path;

    if (!frame.markings || unpaved) return;

    const reversed = { x: -strip.along.x, y: -strip.along.y };
    const first = endMarkings(strip, strip.start, strip.along, strip.first, projection.pixelsPerMetre);
    const second = endMarkings(strip, strip.end, reversed, strip.second, projection.pixelsPerMetre);
    const bars = first.bars + second.bars;
    layers.paint += (bars || first.bands + second.bands) + first.marks + second.marks;
    layers.chevrons += first.chevrons + second.chevrons;

    const line = centreline(strip, first.displacedPx, second.displacedPx);
    if (!line) return;

    const longer = screenStrips
      .filter((other, otherIndex) => otherIndex !== index && isLonger(other, otherIndex, strip, index))
      .map((other) => other.quad);
    layers.centrelines += outsideQuads(line, longer).map(linePath).join("");
  });

  return layers;
}
