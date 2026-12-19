import { useEffect, useMemo, useState } from "react";
import { useAdsbData } from "~/features/adsb/hooks/useAdsbData";
import {
  LibraryFlightRole,
  type LibraryPlace,
  LOCATING_TIMEOUT_MS,
  SKY_AT_DEPARTURE,
} from "~/features/airport/model/airportLibrary.model";
import { anchorAt, flightAnchor } from "~/features/airport/model/calculation/nearestAnchor.calculation";
import { useGroundStop } from "~/features/flight/hooks/useGroundStop";
import { useLiveFlightPath } from "~/features/flight/hooks/useLiveFlightPath";
import { useNextFlight } from "~/features/flight/hooks/useNextFlight";
import { useRecentFlights } from "~/features/flight/hooks/useRecentFlights";
import { isInFlightStatus } from "~/features/flight/model/calculation/flight.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { isWithin } from "~/features/flight/model/policy/lifecycle.policy";
import { useUserTravels } from "~/features/user/hooks/useUserTravels";

export function useBetweenFlightsPlace(): LibraryPlace {
  const { lastFlight, loading: loadingLast } = useRecentFlights();
  const { currentLocation, latestTravel, loading: loadingTravels } = useUserTravels();
  const { nextFlight, loadingNextFlight, refresh } = useNextFlight();
  const { groundStop, loading: loadingGround } = useGroundStop(
    loadingLast ? null : currentLocation,
    latestTravel,
    lastFlight,
  );
  const groundAirport = groundStop?.airport ?? null;
  const anchor = useMemo(() => (groundAirport ? anchorAt(groundAirport) : null), [groundAirport]);

  useEffect(refresh, [refresh]);

  return {
    anchor,
    locating: loadingLast || loadingTravels || loadingGround,
    flight: nextFlight,
    flightRole: LibraryFlightRole.Next,
    loadingFlight: loadingNextFlight,
    groundSince: groundStop?.since ?? null,
    skyTimezone: groundAirport?.timezone ?? null,
  };
}

export function useCurrentFlightPlace(flight: Flight): LibraryPlace {
  const path = useLiveFlightPath(flight);
  const { lastRequestedAt } = useAdsbData();
  const position = path.at(-1) ?? null;
  const anchor = useMemo(() => flightAnchor(flight, position), [flight, position]);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setGaveUp(true), LOCATING_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, []);

  return {
    anchor,
    locating: anchor === null && lastRequestedAt === null && !gaveUp && isInFlightStatus(flight.status),
    flight,
    flightRole: LibraryFlightRole.Current,
    loadingFlight: false,
    groundSince: null,
    skyTimezone: isWithin(flight.status, SKY_AT_DEPARTURE)
      ? flight.departureAirport.timezone
      : flight.destinationAirport.timezone,
  };
}
