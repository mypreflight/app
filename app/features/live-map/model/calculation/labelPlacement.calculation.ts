import type { LabelCandidate, PlacedLabel, ScreenBox } from "~/features/live-map/model/liveMap.model";

const GAP = 10;
const CLEARANCE = 16;

function overlaps(a: ScreenBox, b: ScreenBox): boolean {
  return a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;
}

function contains(outer: ScreenBox, inner: ScreenBox): boolean {
  return (
    inner.left >= outer.left &&
    inner.top >= outer.top &&
    inner.left + inner.width <= outer.left + outer.width &&
    inner.top + inner.height <= outer.top + outer.height
  );
}

function offsetsAround(candidate: LabelCandidate): [number, number][] {
  const { width, height } = candidate;

  return [
    [GAP, -height / 2],
    [-width - GAP, -height / 2],
    [-width / 2, -height - GAP],
    [-width / 2, GAP],
  ];
}

function clearanceOf(candidate: LabelCandidate): ScreenBox {
  return {
    left: candidate.x - CLEARANCE,
    top: candidate.y - CLEARANCE,
    width: 2 * CLEARANCE,
    height: 2 * CLEARANCE,
  };
}

function holds(box: ScreenBox, x: number, y: number): boolean {
  return box.left <= x && x <= box.left + box.width && box.top <= y && y <= box.top + box.height;
}

export function placeLabels(candidates: LabelCandidate[], obstacles: ScreenBox[], area: ScreenBox): PlacedLabel[] {
  const taken: ScreenBox[] = [];
  const placed: PlacedLabel[] = [];
  const clearances = candidates.map(clearanceOf);

  for (const candidate of candidates) {
    const blockers = [...obstacles, ...clearances.filter((box) => !holds(box, candidate.x, candidate.y))];

    for (const [offsetX, offsetY] of offsetsAround(candidate)) {
      const box = {
        left: candidate.x + offsetX,
        top: candidate.y + offsetY,
        width: candidate.width,
        height: candidate.height,
      };

      if (
        contains(area, box) &&
        !taken.some((other) => overlaps(box, other)) &&
        !blockers.some((other) => overlaps(box, other))
      ) {
        taken.push(box);
        placed.push({ id: candidate.id, offsetX, offsetY });
        break;
      }
    }
  }

  return placed;
}
