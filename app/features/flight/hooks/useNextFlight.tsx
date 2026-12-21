import { createContext, type ReactNode, useCallback, useContext, useMemo } from "react";
import { useAuth } from "~/app-state/useAuth";
import { useNextScheduledFlight } from "~/features/flight/hooks/useNextScheduledFlight";
import type { Flight } from "~/features/flight/model/flight.model";
import { useCurrentRotation } from "~/features/rotation/hooks/useCurrentRotation";
import type { Rotation } from "~/features/rotation/model/rotation.model";
import { UserRole } from "~/features/user";

type NextFlightState = {
  rotation: Rotation | null;
  loadingRotation: boolean;
  nextFlight: Flight | null;
  loadingNextFlight: boolean;
  failedNextFlight: boolean;
  refresh: () => void;
};

const NONE: NextFlightState = {
  rotation: null,
  loadingRotation: false,
  nextFlight: null,
  loadingNextFlight: false,
  failedNextFlight: false,
  refresh: () => undefined,
};

const NextFlightContext = createContext<NextFlightState>(NONE);

type NextFlightProviderProps = {
  children: ReactNode;
};

export function NextFlightProvider({ children }: NextFlightProviderProps) {
  const { user } = useAuth();
  const enabled = user?.role === UserRole.CabinCrew;
  const currentFlightId = user?.currentFlightId ?? null;
  const { rotation, loading: loadingRotation, refresh: refreshRotation } = useCurrentRotation(enabled);
  const {
    nextFlight,
    loading: loadingNextFlight,
    failed: failedNextFlight,
    refresh: refreshNextFlight,
  } = useNextScheduledFlight(enabled, currentFlightId);
  const refresh = useCallback(() => {
    refreshRotation();
    refreshNextFlight();
  }, [refreshRotation, refreshNextFlight]);

  const value = useMemo(
    (): NextFlightState =>
      enabled ? { rotation, loadingRotation, nextFlight, loadingNextFlight, failedNextFlight, refresh } : NONE,
    [enabled, rotation, loadingRotation, nextFlight, loadingNextFlight, failedNextFlight, refresh],
  );

  return <NextFlightContext.Provider value={value}>{children}</NextFlightContext.Provider>;
}

export function useNextFlight(): NextFlightState {
  return useContext(NextFlightContext);
}
