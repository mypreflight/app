import { useCallback } from "react";
import { useToast } from "~/app-state/useToast";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { useApi } from "~/shared/api/useApi";

type AssignArrivalStand = (standId: string) => Promise<void>;

/** Stores the tracked flight's arrival stand, from its card and from the search over the map alike. */
export function useAssignArrivalStand(flightId: string): AssignArrivalStand {
  const { reload } = useTrackedFlight();
  const { flightService } = useApi();
  const { success, error } = useToast();

  return useCallback(
    async (standId: string) => {
      try {
        await flightService.assignArrivalParkingPosition(flightId, standId);
        await reload();
        success("Arrival parking stand updated.");
      } catch {
        error("Failed to update arrival parking stand. Try again.");
      }
    },
    [flightService, flightId, reload, success, error],
  );
}
