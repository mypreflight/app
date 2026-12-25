import React from "react";
import { equipmentOf } from "~/features/parking-position/model/calculation/standTable.calculation";
import type { ParkingPosition } from "~/features/parking-position/model/parkingPosition.model";
import { StandEquipment } from "~/features/parking-position/model/standTable.model";

export const EQUIPMENT_LABELS: Record<StandEquipment, string> = {
  [StandEquipment.Bridge]: "Bridge",
  [StandEquipment.Stairs]: "Stairs",
  [StandEquipment.Gpu]: "GPU",
  [StandEquipment.Pca]: "PCA",
  [StandEquipment.Fuel]: "Fuel",
  [StandEquipment.Deicing]: "De-ice",
};

type Props = {
  stand: ParkingPosition;
};

export function StandEquipmentCell({ stand }: Props) {
  const held = equipmentOf(stand);

  if (held.length === 0) return <span className="text-gray-500 dark:text-gray-400">No equipment recorded</span>;

  return (
    <ul className="grid max-w-88 grid-cols-6 gap-1">
      {Object.values(StandEquipment).map((equipment) =>
        held.includes(equipment) ? (
          <li
            key={equipment}
            className="rounded-md bg-indigo-50 py-0.5 text-center text-xs/5 font-medium text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200"
          >
            {EQUIPMENT_LABELS[equipment]}
          </li>
        ) : (
          <li
            key={equipment}
            aria-hidden={true}
            className="py-0.5 text-center text-xs/5 text-gray-400 dark:text-gray-600"
          >
            –
          </li>
        ),
      )}
    </ul>
  );
}
