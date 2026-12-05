import type { HoldDeckName, LoadingPosition } from "~/features/cargo-hold/model/cargoHold.model";
import type { CargoShipmentEntry, CargoUnitEntry } from "~/features/cargo-manifest/model/cargoManifest.model";

export type IndexedShipment = {
  shipment: CargoShipmentEntry;
  unit: CargoUnitEntry;
  loadingPosition: LoadingPosition | null;
  compartment: number | null;
  deck: HoldDeckName | null;
};
