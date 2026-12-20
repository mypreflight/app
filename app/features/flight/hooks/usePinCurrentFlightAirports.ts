import { useEffect } from "react";
import { usePinnedAirports } from "~/features/airport/hooks/usePinnedAirports";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import { settleFlightPins } from "~/features/flight/model/calculation/pinnedAirports.calculation";
import type { PinnedFlight } from "~/features/flight/model/pinnedAirports.model";
import { useLocalStorage } from "~/shared/hooks/useLocalStorage";

export const PINNED_FLIGHTS_KEY = "pinnedFlightAirports";

export function usePinCurrentFlightAirports() {
  const { currentFlight, loading, failed } = useCurrentFlight();
  const { pinned, pin, unpin } = usePinnedAirports();
  const [pinnedFlights, setPinnedFlights] = useLocalStorage<PinnedFlight[]>(PINNED_FLIGHTS_KEY, []);

  useEffect(() => {
    if (loading || failed) {
      return;
    }

    const settled = settleFlightPins(
      pinnedFlights,
      pinned.map(({ id }) => id),
      currentFlight?.id ?? null,
      currentFlight?.airports ?? [],
    );

    if (
      settled.pin.length === 0 &&
      settled.unpin.length === 0 &&
      JSON.stringify(settled.records) === JSON.stringify(pinnedFlights)
    ) {
      return;
    }

    for (const id of settled.unpin) {
      unpin(id);
    }
    for (const airport of settled.pin) {
      pin(airport);
    }
    setPinnedFlights(settled.records);
  }, [currentFlight, loading, failed, pinned, pinnedFlights, pin, unpin, setPinnedFlights]);
}
