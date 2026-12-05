import { compartmentsOf } from "~/features/cargo-hold/model/calculation/cargoHold.calculation";
import type { HoldVariant } from "~/features/cargo-hold/model/cargoHold.model";
import type { HoldReading } from "~/features/cargo-hold/model/holdReading.model";
import { designatorOf } from "~/features/cargo-hold/model/mapper/designator.mapper";
import type { FlightCargoManifest } from "~/features/cargo-manifest/model/cargoManifest.model";
import type { LoadedPosition, LoadIndex } from "~/features/cargo-manifest/model/loadReadings.model";
import { asHoldReading, LOAD_READINGS } from "~/features/cargo-manifest/model/mapper/loadReadings.mapper";

export function loadIndexOf(manifest: FlightCargoManifest, variant: HoldVariant | null): LoadIndex {
  const byPosition = new Map<string, LoadedPosition>();

  for (const unit of manifest.units) {
    if (unit.loadingPosition !== null) {
      byPosition.set(designatorOf(unit.loadingPosition), { unit, vacatedBy: null });
    }
  }

  for (const unit of manifest.units) {
    for (const shipment of unit.shipments) {
      if (shipment.offloadedFromPosition === null) {
        continue;
      }
      const vacated = designatorOf(shipment.offloadedFromPosition);
      if (!byPosition.has(vacated)) {
        byPosition.set(vacated, { unit: null, vacatedBy: shipment.awb });
      }
    }
  }

  return {
    byPosition,
    compartments: new Map(variant === null ? [] : compartmentsOf(variant).map((c) => [c.number, c])),
  };
}

export function loadedReadings(manifest: FlightCargoManifest, variant: HoldVariant | null): HoldReading[] {
  const load = loadIndexOf(manifest, variant);
  return LOAD_READINGS.map((reading) => asHoldReading(reading, load, manifest));
}
