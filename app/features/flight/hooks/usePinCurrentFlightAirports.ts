import { useEffect } from "react";
import { usePinnedAirports } from "~/features/airport/hooks/usePinnedAirports";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import { airportsInRoleOrder } from "~/features/flight/model/calculation/pinnedAirports.calculation";
import { useLocalStorage } from "~/shared/hooks/useLocalStorage";

export const PINNED_FLIGHTS_KEY = "pinnedFlightAirports";

const REMEMBERED_FLIGHTS = 50;

type PinnedFlight = {
  flightId: string;
  airportIds: string[];
};

export function usePinCurrentFlightAirports() {
  const { currentFlight } = useCurrentFlight();
  const { pin, isPinned } = usePinnedAirports();
  const [pinnedFlights, setPinnedFlights] = useLocalStorage<PinnedFlight[]>(PINNED_FLIGHTS_KEY, []);

  useEffect(() => {
    if (currentFlight === null || pinnedFlights.some(({ flightId }) => flightId === currentFlight.id)) {
      return;
    }

    const added = airportsInRoleOrder(currentFlight.airports).filter(({ id }) => !isPinned(id));

    for (const airport of added) {
      pin(airport);
    }

    setPinnedFlights((current) =>
      [...current, { flightId: currentFlight.id, airportIds: added.map(({ id }) => id) }].slice(-REMEMBERED_FLIGHTS),
    );
  }, [currentFlight, pinnedFlights, pin, isPinned, setPinnedFlights]);
}
