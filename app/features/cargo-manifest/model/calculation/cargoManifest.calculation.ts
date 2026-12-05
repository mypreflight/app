import {
  type CargoShipmentEntry,
  type CargoUnitEntry,
  TransferRole,
} from "~/features/cargo-manifest/model/cargoManifest.model";

export function isTransfer(shipment: CargoShipmentEntry): boolean {
  return shipment.transferRole !== TransferRole.Local;
}

export function continuesBeyond(shipment: CargoShipmentEntry): boolean {
  return shipment.onwardFlightNumber !== null;
}

export function unitTotalKg(unit: CargoUnitEntry): number {
  return unit.grossKg + unit.tareKg;
}
