import { useAuth } from "~/app-state/useAuth";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import { useNextFlight } from "~/features/flight/hooks/useNextFlight";

export enum FlightTabKind {
  Current = "current",
  Next = "next",
  Loading = "loading",
  None = "none",
}

export type FlightTab = {
  kind: FlightTabKind;
  flightId: string | null;
  flightNumber: string | null;
};

export function useFlightTab(): FlightTab {
  const { user } = useAuth();
  const { currentFlight } = useCurrentFlight();
  const { nextFlight, loadingRotation, loadingNextFlight } = useNextFlight();
  const currentFlightId = currentFlight?.id ?? user?.currentFlightId ?? null;

  if (currentFlightId) {
    return {
      kind: FlightTabKind.Current,
      flightId: currentFlightId,
      flightNumber: currentFlight?.flightNumber ?? null,
    };
  }

  if (loadingRotation || loadingNextFlight) {
    return { kind: FlightTabKind.Loading, flightId: null, flightNumber: null };
  }

  if (nextFlight) {
    return { kind: FlightTabKind.Next, flightId: nextFlight.id, flightNumber: nextFlight.flightNumber };
  }

  return { kind: FlightTabKind.None, flightId: null, flightNumber: null };
}
