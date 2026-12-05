import { isPalletPosition } from "~/features/cargo-hold/model/calculation/holdReading.calculation";
import { type HoldPosition, PositionSide } from "~/features/cargo-hold/model/cargoHold.model";
import type { HoldReading, LegendEntry } from "~/features/cargo-hold/model/holdReading.model";
import { designatorOf } from "~/features/cargo-hold/model/mapper/designator.mapper";
import { acceptedTypes } from "~/features/cargo-hold/model/policy/positionFit.policy";
import { toHuman } from "~/i18n/translate";

const CONTAINER_FILL = "border-gray-300 bg-gray-100 dark:border-gray-600 dark:bg-gray-700";

const PALLET_FILL = "border-gray-400 bg-gray-200 dark:border-gray-500 dark:bg-gray-600";

export function describePosition(position: HoldPosition): string {
  const types = acceptedTypes(position);
  const fits = types.length === 0 ? "no catalogued device" : types.join(", ");
  const side = toHuman.cargoHold.positionSide(position.side);
  return `Position ${designatorOf(position)}, ${side.toLowerCase()}, accepts ${fits}, up to ${position.maxWeightKg} kg`;
}

export const acceptedReading: HoldReading = {
  key: "accepted",
  label: "What the position accepts",
  appearanceOf: (position) => ({
    fill: isPalletPosition(position) ? PALLET_FILL : CONTAINER_FILL,
    description: describePosition(position),
  }),
  legendFor: (positions) => {
    const entries: LegendEntry[] = [];
    if (positions.some((position) => !isPalletPosition(position))) {
      entries.push({ key: "container", fill: CONTAINER_FILL, label: "Container position" });
    }
    if (positions.some(isPalletPosition)) {
      entries.push({ key: "pallet", fill: PALLET_FILL, label: "Pallet position" });
    }
    return entries;
  },
};

export function pairLabel(position: HoldPosition): string {
  return position.side === PositionSide.Full ? "Full width" : position.side;
}
