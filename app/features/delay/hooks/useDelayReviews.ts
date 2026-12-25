import { useCallback, useEffect, useState } from "react";
import { useDataRefresh } from "~/app-state/useDataRefresh";
import type { DelayReview } from "~/features/delay/model/delayReview.model";
import type { DelayRequestStatusFilter } from "~/features/delay/request";
import type { Flight } from "~/features/flight/model/flight.model";
import { FlightFlag } from "~/features/flight/model/flightListQuery.model";
import { type ApiServices, useApi } from "~/shared/api/useApi";

const FLIGHTS_PER_REQUEST = 100;

type DelayReviews = {
  reviews: DelayReview[] | null;
  hasFailed: boolean;
  retry: () => void;
};

async function fetchDelayedFlights(
  flightService: ApiServices["flightService"],
  flightIds: string[],
): Promise<Map<string, Flight>> {
  const found = new Map<string, Flight>();
  const isMissing = (id: string) => !found.has(id);

  for (let page = 1; flightIds.some(isMissing); page++) {
    const { flights, totalCount } = await flightService.fetchFlightPage(
      new URLSearchParams({ status: FlightFlag.Delayed, page: String(page), limit: String(FLIGHTS_PER_REQUEST) }),
    );
    for (const flight of flights) found.set(flight.id, flight);
    if (page * FLIGHTS_PER_REQUEST >= totalCount) break;
  }

  const missed = await Promise.all(flightIds.filter(isMissing).map((id) => flightService.fetchById(id)));
  for (const flight of missed) found.set(flight.id, flight);

  return found;
}

export function useDelayReviews(status: DelayRequestStatusFilter): DelayReviews {
  const { delayService, flightService } = useApi();
  const { markRefreshed } = useDataRefresh();
  const [reviews, setReviews] = useState<DelayReview[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const load = useCallback(() => {
    let isStale = false;
    setReviews(null);
    setHasFailed(false);

    const read = async () => {
      const requests = await delayService.list(status);
      const listed = status === "pending" ? requests.filter(({ hasPendingReports }) => hasPendingReports) : requests;
      const flights = await fetchDelayedFlights(
        flightService,
        listed.map(({ flightId }) => flightId),
      );

      return listed.flatMap((delayRequest) => {
        const flight = flights.get(delayRequest.flightId);

        return flight === undefined ? [] : [{ delayRequest, flight }];
      });
    };

    read()
      .then((loaded) => {
        if (isStale) return;
        setReviews(loaded);
        markRefreshed();
      })
      .catch((error: unknown) => {
        if (isStale) return;
        console.error("Failed to load delay reviews", error);
        setHasFailed(true);
      });

    return () => {
      isStale = true;
    };
  }, [delayService, flightService, markRefreshed, status]);

  useEffect(() => load(), [load]);

  return { reviews, hasFailed, retry: load };
}
