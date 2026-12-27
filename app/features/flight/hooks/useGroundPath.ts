import { useMemo } from "react";
import { useAdsbData } from "~/features/adsb/hooks/useAdsbData";
import { pathSince } from "~/features/flight/model/calculation/groundPosition.calculation";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import { distanceInMetres } from "~/shared/lib/greatCircle";
import type { Coordinates } from "~/shared/models/coordinates";

/** Farther out than this the aircraft has left the airport, or not reached it yet. */
const AROUND_AIRPORT_METRES = 15_000;

const NOT_HERE: FlightPathElement[] = [];

/** What the aircraft has taxied at an airport since then, its position now last; empty while it is elsewhere. */
export function useGroundPath(airport: Coordinates, since: Date | null): FlightPathElement[] {
  const { flightPath } = useAdsbData();
  const { latitude, longitude } = airport;

  return useMemo(() => {
    const latest = flightPath.at(-1);
    if (latest === undefined || distanceInMetres(latest, { latitude, longitude }) > AROUND_AIRPORT_METRES) {
      return NOT_HERE;
    }

    return since === null ? [latest] : pathSince(flightPath, since);
  }, [flightPath, latitude, longitude, since]);
}
