import type { ColdChain } from "~/features/cargo-manifest/model/cargoManifest.model";
import type { ColdChainEntry } from "~/features/cargo-manifest/model/coldChain.model";
import type { IndexedShipment } from "~/features/cargo-manifest/model/shipmentIndex.model";

export function coldChainEntries(shipments: IndexedShipment[]): ColdChainEntry[] {
  return shipments
    .filter(
      (entry): entry is IndexedShipment & { shipment: { coldChain: ColdChain } } => entry.shipment.coldChain !== null,
    )
    .map(({ shipment }) => {
      const coldChain = shipment.coldChain as ColdChain;
      const span = Math.max(coldChain.enduranceHours, coldChain.exposureHours);

      return {
        awb: shipment.awb,
        description: shipment.description,
        coldChain,
        exposureFraction: span === 0 ? 0 : Math.min(coldChain.exposureHours / span, 1),
        marginFraction: span === 0 ? 0 : Math.max(coldChain.marginHours, 0) / span,
      };
    });
}
