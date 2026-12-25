import { type Rotation, type RotationLeg, RotationStatus } from "~/features/rotation/model/rotation.model";
import { dayRangeOf, isWithinDays } from "~/shared/lib/dayRange";
import { anyOfFilter, type TableFilter, textFilter } from "~/shared/lib/tableFilters";
import type { ListOrder, StatusTone } from "~/shared/ui/DataTable/dataTable.model";

const TONES: Record<RotationStatus, StatusTone> = {
  [RotationStatus.Draft]: "gray",
  [RotationStatus.Ready]: "indigo",
  [RotationStatus.InProgress]: "sky",
  [RotationStatus.Finished]: "green",
  [RotationStatus.Canceled]: "hollow",
};

export function rotationToneOf(status: RotationStatus): StatusTone {
  return TONES[status];
}

export function startsElsewhere(legs: RotationLeg[], index: number): boolean {
  return index > 0 && legs[index].departure.id !== legs[index - 1].arrival.id;
}

export function hasGap(legs: RotationLeg[]): boolean {
  return legs.some((_, index) => startsElsewhere(legs, index));
}

export function inOrder(rotations: Rotation[], order: ListOrder): Rotation[] {
  const startOf = ({ firstLeg }: Rotation) => firstLeg?.offBlockTime.getTime() ?? Number.POSITIVE_INFINITY;
  const oldest = rotations.toSorted(
    (left, right) => startOf(left) - startOf(right) || left.name.localeCompare(right.name),
  );

  return order === "oldest" ? oldest : oldest.reverse();
}

export const ROTATION_FILTERS: TableFilter<Rotation>[] = [
  textFilter("search", ({ name, legs }) => [name, ...legs.map(({ flightNumber }) => flightNumber)]),
  {
    params: ["from", "to"],
    accepts: ({ legs }, params) => {
      const range = dayRangeOf(params.get("from"), params.get("to"));

      return legs.some(({ offBlockTime, onBlockTime }) => isWithinDays(range, offBlockTime, onBlockTime));
    },
  },
  anyOfFilter("airport", ({ legs }) => legs.flatMap(({ departure, arrival }) => [departure.id, arrival.id])),
  anyOfFilter("pilot", ({ pilotId }) => [pilotId]),
  anyOfFilter("status", ({ status }) => [status]),
];
