import { useEffect, useState } from "react";
import type { Airport } from "~/features/airport";
import type { Flight } from "~/features/flight/model/flight.model";
import type { UserTravel } from "~/features/travel/model/travel.model";
import { useApi } from "~/shared/api/useApi";

type FetchedOrigin = {
  id: string;
  airport: Airport | null;
};

export function useTravelOrigin(travel: UserTravel | null, arrivedOn: Flight | null, here: Airport): Airport | null {
  const { airportService } = useApi();
  const [fetched, setFetched] = useState<FetchedOrigin | null>(null);
  const departureId =
    arrivedOn === null && travel !== null && travel.destinationAirport.id === here.id
      ? travel.departureAirport.id
      : null;
  const needsFetch = departureId !== null && departureId !== here.id;

  useEffect(() => {
    if (!needsFetch || departureId === null) return;

    let cancelled = false;
    airportService
      .fetchById(departureId)
      .then((airport) => !cancelled && setFetched({ id: departureId, airport }))
      .catch((err) => {
        console.error("Cannot fetch the airport the last travel left from", err);
        if (!cancelled) setFetched({ id: departureId, airport: null });
      });

    return () => {
      cancelled = true;
    };
  }, [airportService, departureId, needsFetch]);

  if (arrivedOn !== null) {
    return arrivedOn.departureAirport.id === here.id ? null : arrivedOn.departureAirport;
  }

  return needsFetch && fetched?.id === departureId ? fetched.airport : null;
}
