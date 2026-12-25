import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import {
  BridgeAvailability,
  DeicingCapability,
  FuelingOption,
  GroundUnitAvailability,
  type ParkingPosition,
  StairsBoarding,
} from "~/features/parking-position/model/parkingPosition.model";
import { StandEquipment } from "~/features/parking-position/model/standTable.model";
import { allOfFilter, anyOfFilter, type TableFilter, textFilter } from "~/shared/lib/tableFilters";

export function equipmentOf(stand: ParkingPosition): StandEquipment[] {
  const held: Record<StandEquipment, boolean> = {
    [StandEquipment.Bridge]: stand.bridge !== BridgeAvailability.No,
    [StandEquipment.Stairs]: stand.stairs !== StairsBoarding.No,
    [StandEquipment.Gpu]: stand.gpu !== GroundUnitAvailability.No,
    [StandEquipment.Pca]: stand.pca !== GroundUnitAvailability.No,
    [StandEquipment.Fuel]: stand.fuelingOptions !== FuelingOption.None,
    [StandEquipment.Deicing]: stand.deicing !== DeicingCapability.No,
  };

  return Object.values(StandEquipment).filter((equipment) => held[equipment]);
}

export const STAND_FILTERS: TableFilter<ParkingPosition>[] = [
  textFilter("search", ({ name }) => [name, standName(name)]),
  anyOfFilter("terminal", ({ terminalId }) => [terminalId]),
  anyOfFilter("position", ({ location }) => [location]),
  allOfFilter("equipment", equipmentOf),
];

export function byStandName(left: ParkingPosition, right: ParkingPosition): number {
  return standName(left.name).localeCompare(standName(right.name), "en", { numeric: true });
}
