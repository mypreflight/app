import type { CargoUnitEntry, FlightCargoManifest } from "~/features/cargo-manifest/model/cargoManifest.model";
import type { IndexedShipment } from "~/features/cargo-manifest/model/shipmentIndex.model";

export function shipmentIndex(manifest: FlightCargoManifest): IndexedShipment[] {
  return manifest.units.flatMap((unit) =>
    unit.shipments.map((shipment) => ({
      shipment,
      unit,
      loadingPosition: unit.loadingPosition,
      compartment: unit.compartment,
      deck: unit.deck,
    })),
  );
}

export function unitsCarryingShipments(manifest: FlightCargoManifest): CargoUnitEntry[] {
  return manifest.units.filter((unit) => unit.shipments.length > 0);
}
