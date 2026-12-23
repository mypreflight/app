import type { LatLngTuple } from "leaflet";
import type { AirportBuilding, AirportBuildingKind } from "~/features/airport/model/airportBuilding.model";
import { placeApronName } from "~/features/airport/model/calculation/apronNamePlace.calculation";
import { centerOf } from "~/features/airport/model/calculation/areaCenter.calculation";
import type { DeicingPad, MappedApron } from "~/features/airport/model/deicingPad.model";
import type { TaxiwayLabel } from "~/features/taxiway/model/calculation/taxiwayLabels.calculation";
import type { Taxiway } from "~/features/taxiway/model/taxiway.model";

const KIND_NAMES: Record<AirportBuildingKind, string | null> = {
  hangar: null,
  cargo: null,
  "fire-station": "Fire station",
  other: null,
};

export type AreaName = TaxiwayLabel & {
  clearance: number;
};

export function apronNames(
  aprons: MappedApron[],
  pads: DeicingPad[],
  taxiways: Taxiway[],
  buildings: LatLngTuple[][],
): AreaName[] {
  return aprons
    .filter(({ id }) => pads.every((pad) => pad.id !== id))
    .flatMap(({ id, ref, path }) =>
      ref === null
        ? []
        : [
            {
              key: String(id),
              ref: ref.toUpperCase(),
              length: path.length,
              ...placeApronName(ref, path, taxiways, buildings),
            },
          ],
    );
}

export function buildingNames(buildings: AirportBuilding[]): AreaName[] {
  return buildings.flatMap(({ id, kind, path }) => {
    const label = KIND_NAMES[kind];
    return label === null
      ? []
      : [
          {
            key: String(id),
            ref: label,
            length: path.length,
            position: centerOf(path),
            clearance: Number.POSITIVE_INFINITY,
          },
        ];
  });
}
