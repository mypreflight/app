import { seatKey } from "~/features/cabin-layout/model/calculation/seatIndex.calculation";
import { type FlightManifest, PassengerStatus } from "~/features/flight/model/flight.model";
import type { ManifestReconciliation } from "~/features/flight/model/reconciliation.model";

export function reconcileManifest(released: FlightManifest, boarded: FlightManifest): ManifestReconciliation | null {
  const seated = new Map(
    released.passengers.map((passenger) => [seatKey(passenger.deck, passenger.designator), passenger]),
  );

  let added = 0;
  let noShows = 0;

  for (const passenger of boarded.passengers) {
    const before = seated.get(seatKey(passenger.deck, passenger.designator));

    if (before === undefined) {
      added += 1;
      continue;
    }

    if (passenger.status === PassengerStatus.NoShow && before.status !== PassengerStatus.NoShow) {
      noShows += 1;
    }
  }

  return added === 0 && noShows === 0 ? null : { added, noShows };
}
