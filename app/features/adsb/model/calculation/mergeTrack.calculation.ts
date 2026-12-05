import type { FlightPathElement } from "~/features/flight";

export function mergeTrack(held: FlightPathElement[], received: FlightPathElement[]): FlightPathElement[] {
  const byTime = new Map<number, FlightPathElement>();

  for (const position of [...held, ...received]) {
    byTime.set(Date.parse(position.date), position);
  }

  if (byTime.size === held.length) {
    return held;
  }

  return [...byTime.entries()].sort(([a], [b]) => a - b).map(([, position]) => position);
}
