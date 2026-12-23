import { FEET_PER_METRE } from "~/features/debrief/model/calculation/debrief.calculation";
import { headingDifference, placeInFrame } from "~/features/debrief/model/calculation/runwayFrame.calculation";
import type { RunwayFrame, TracePoint } from "~/features/debrief/model/debrief.model";
import type { FlatPaint, PlanOutline, ReplayPose } from "~/features/debrief/model/replay.model";
import { computeRunwayPlate } from "~/features/runway/model/calculation/runwayMarkings.calculation";
import type { Runway } from "~/features/runway/model/runway.model";
import { lerp } from "~/shared/lib/easing";
import { pointAtDistance } from "~/shared/lib/greatCircle";

const CURVE_STEPS = 6;
const DASH_M = 30;
const DASH_EVERY_M = 50;
const DASH_WIDTH_M = 0.9;
const EDGE_LINE_WIDTH_M = 0.9;

type Axis = "along" | "right" | "height";

function rateAt(points: TracePoint[], index: number, axis: Axis): number {
  const before = points[Math.max(0, index - 1)];
  const after = points[Math.min(points.length - 1, index + 1)];

  return after.at === before.at ? 0 : (after[axis] - before[axis]) / (after.at - before.at);
}

function smoothly(points: TracePoint[], index: number, fraction: number, axis: Axis): number {
  const [from, to] = [points[index], points[index + 1]];
  const span = to.at - from.at;
  const t = fraction;

  return (
    (2 * t ** 3 - 3 * t ** 2 + 1) * from[axis] +
    (t ** 3 - 2 * t ** 2 + t) * span * rateAt(points, index, axis) +
    (3 * t ** 2 - 2 * t ** 3) * to[axis] +
    (t ** 3 - t ** 2) * span * rateAt(points, index + 1, axis)
  );
}

export function momentIndex(points: TracePoint[], at: number): number {
  let low = 0;
  let high = points.length - 1;

  while (low < high) {
    const middle = Math.ceil((low + high) / 2);

    if (points[middle].at <= at) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }

  return low;
}

export function nearestPoint(points: TracePoint[], at: number): TracePoint {
  const index = momentIndex(points, at);
  const next = points[index + 1];

  return next !== undefined && next.at - at < at - points[index].at ? next : points[index];
}

export function poseAt(points: TracePoint[], at: number, bearing: number): ReplayPose {
  const index = Math.min(momentIndex(points, at), Math.max(0, points.length - 2));
  const from = points[index];
  const to = points[index + 1] ?? from;
  const fraction = to.at === from.at ? 0 : Math.min(1, Math.max(0, (at - from.at) / (to.at - from.at)));
  const angle = (read: (point: TracePoint) => number | null) => lerp(read(from) ?? 0, read(to) ?? 0, fraction);
  const yaw = ({ moment }: TracePoint) => (moment.heading === null ? 0 : headingDifference(bearing, moment.heading));
  const place = (axis: Axis) => (to === from ? from[axis] : smoothly(points, index, fraction, axis));

  return {
    along: place("along"),
    right: place("right"),
    up: Math.max(0, place("height")) / FEET_PER_METRE,
    pitch: angle(({ moment }) => moment.pitch),
    bank: angle(({ moment }) => moment.bank),
    yaw: angle(yaw),
  };
}

function bezier(from: number, first: number, second: number, to: number, t: number): number {
  const s = 1 - t;

  return s ** 3 * from + 3 * s ** 2 * t * first + 3 * s * t ** 2 * second + t ** 3 * to;
}

export function planOutlines(path: string): PlanOutline[] {
  const outlines: [number, number][][] = [];
  const commands = path.match(/[MLCQZ][^MLCQZ]*/g) ?? [];

  for (const command of commands) {
    const numbers = (command.slice(1).match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const outline = outlines.at(-1);
    const [x0, y0] = outline?.at(-1) ?? [0, 0];

    if (command[0] === "M") {
      outlines.push([[numbers[0], numbers[1]]]);
    } else if (command[0] === "L") {
      for (let index = 0; index < numbers.length; index += 2) {
        outline?.push([numbers[index], numbers[index + 1]]);
      }
    } else if (command[0] === "C") {
      const [x1, y1, x2, y2, x3, y3] = numbers;
      for (let step = 1; step <= CURVE_STEPS; step += 1) {
        const t = step / CURVE_STEPS;
        outline?.push([bezier(x0, x1, x2, x3, t), bezier(y0, y1, y2, y3, t)]);
      }
    } else if (command[0] === "Q") {
      const [x1, y1, x2, y2] = numbers;
      outline?.push([(x0 + 2 * x1 + x2) / 4, (y0 + 2 * y1 + y2) / 4], [x2, y2]);
    }
  }

  return outlines;
}

function rectangle(along: number, right: number, length: number, width: number): FlatPaint {
  return [
    [along, right - width / 2],
    [along + length, right - width / 2],
    [along + length, right + width / 2],
    [along, right + width / 2],
  ];
}

export function runwayPaint(frame: RunwayFrame, runway: Runway): FlatPaint[] {
  const { origin, bearing, pavementStart, pavementEnd, opposite, width } = frame;
  const point = (along: number): [number, number] =>
    pointAtDistance([origin.latitude, origin.longitude], along < 0 ? bearing + 180 : bearing, Math.abs(along));
  const length = pavementEnd - pavementStart;
  const ends = [
    { ...runway, displace: -pavementStart, length },
    ...(opposite === null ? [] : [{ ...opposite, length }]),
  ];
  const plate = computeRunwayPlate({
    key: runway.id,
    polygon: [],
    centerline: [point(pavementStart), point(pavementEnd)],
    ends,
  });
  const painted = [
    ...plate.thresholdBars,
    ...plate.touchdownBars,
    ...plate.aimingPoints,
    ...plate.displacedBars,
    ...plate.chevrons,
  ].map(
    (ring): FlatPaint =>
      ring.map(([latitude, longitude]) => {
        const { along, right } = placeInFrame(frame, { latitude, longitude });

        return [along, right];
      }),
  );

  if (plate.paintedCenterline === null) {
    return painted;
  }

  const [from, to] = plate.paintedCenterline.map(
    ([latitude, longitude]) => placeInFrame(frame, { latitude, longitude }).along,
  );
  const dashes = Array.from({ length: Math.floor((to - from) / DASH_EVERY_M) }, (_, index) =>
    rectangle(from + index * DASH_EVERY_M, 0, DASH_M, DASH_WIDTH_M),
  );
  const edges = [-1, 1].map((side) =>
    rectangle(pavementStart, side * (width / 2 - EDGE_LINE_WIDTH_M), length, EDGE_LINE_WIDTH_M),
  );

  return [...painted, ...dashes, ...edges];
}
