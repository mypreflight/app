import type { TracePoint } from "~/features/debrief/model/debrief.model";

function momentIndex(points: TracePoint[], at: number): number {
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
