import type { Point } from "~/features/user/model/gsxPassengerFlow.model";

const ARROW_SIZE = 4;

export function pointAlong(route: Point[], distance: number): Point {
  let remaining = distance;

  for (const [index, start] of route.slice(0, -1).entries()) {
    const end = route[index + 1];
    const length = Math.hypot(end.x - start.x, end.y - start.y);

    if (remaining <= length) {
      const progress = remaining / length;

      return { x: start.x + (end.x - start.x) * progress, y: start.y + (end.y - start.y) * progress };
    }

    remaining -= length;
  }

  return route[route.length - 1];
}

export function arrowheadAt(route: Point[]): string {
  const tip = route[route.length - 1];
  const before = route[route.length - 2];
  const length = Math.hypot(tip.x - before.x, tip.y - before.y);
  const along = { x: (tip.x - before.x) / length, y: (tip.y - before.y) / length };
  const barb = (side: number) =>
    `${tip.x - along.x * ARROW_SIZE - along.y * ARROW_SIZE * side} ${tip.y - along.y * ARROW_SIZE + along.x * ARROW_SIZE * side}`;

  return `M${barb(1)} L${tip.x} ${tip.y} L${barb(-1)}`;
}
