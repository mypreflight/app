type ScreenPoint = { x: number; y: number };

export type PickCandidate = {
  key: string;
  isArea: boolean;
  lines: ScreenPoint[][];
};

function distanceToSegment(point: ScreenPoint, start: ScreenPoint, end: ScreenPoint): number {
  const width = end.x - start.x;
  const height = end.y - start.y;
  const squared = width * width + height * height;
  const along =
    squared === 0
      ? 0
      : Math.max(0, Math.min(1, ((point.x - start.x) * width + (point.y - start.y) * height) / squared));

  return Math.hypot(point.x - start.x - along * width, point.y - start.y - along * height);
}

function distanceToLine(point: ScreenPoint, line: ScreenPoint[]): number {
  return Math.min(...line.map((start, index) => distanceToSegment(point, start, line[index + 1] ?? start)));
}

function isInside(point: ScreenPoint, ring: ScreenPoint[]): boolean {
  let inside = false;

  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const a = ring[index];
    const b = ring[previous];
    if (a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }

  return inside;
}

function boxArea(lines: ScreenPoint[][]): number {
  const points = lines.flat();
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);

  return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
}

export function pickNearest(candidates: PickCandidate[], point: ScreenPoint, tolerance: number): string | null {
  const reached = candidates
    .map(({ key, isArea, lines }) => ({
      key,
      size: boxArea(lines),
      distance:
        isArea && lines.some((ring) => isInside(point, ring))
          ? 0
          : Math.min(...lines.map((line) => distanceToLine(point, line))),
    }))
    .filter(({ distance }) => distance <= tolerance)
    .sort((a, b) => a.distance - b.distance || a.size - b.size);

  return reached[0]?.key ?? null;
}
