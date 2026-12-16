import { useEffect, useState } from "react";
import type { Airport } from "~/features/airport";
import type { Flight } from "~/features/flight/model/flight.model";
import type { UserTravel } from "~/features/travel/model/travel.model";
import { useApi } from "~/shared/api/useApi";

type FetchedOrigin = {
  id: string;
  airport: Airport | null;
};

export type TravelOrigin = {
  airport: Airport | null;
  settled: boolean;
};

export function useTravelOrigin(travel: UserTravel | null, arrivedOn: Flight | null, here: Airport): TravelOrigin {
  const { airportService } = useApi();
  const [fetched, setFetched] = useState<FetchedOrigin | null>(null);
  const departureId =
    arrivedOn === null && travel !== null && travel.destinationAirport.id === here.id
      ? travel.departureAirport.id
      : null;
  const fetchId = departureId !== null && departureId !== here.id ? departureId : null;

  useEffect(() => {
    if (fetchId === null) return;

    let cancelled = false;
    airportService
      .fetchById(fetchId)
      .then((airport) => !cancelled && setFetched({ id: fetchId, airport }))
      .catch((err) => {
        console.error("Cannot fetch the airport the last travel left from", err);
        if (!cancelled) setFetched({ id: fetchId, airport: null });
      });

    return () => {
      cancelled = true;
    };
  }, [airportService, fetchId]);

  if (arrivedOn !== null) {
    return {
      airport: arrivedOn.departureAirport.id === here.id ? null : arrivedOn.departureAirport,
      settled: true,
    };
  }

  if (fetchId === null) {
    return { airport: null, settled: true };
  }

  return fetched?.id === fetchId ? { airport: fetched.airport, settled: true } : { airport: null, settled: false };
}
