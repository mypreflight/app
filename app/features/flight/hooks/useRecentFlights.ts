import { useCallback, useEffect, useMemo, useState } from "react";
import { type Flight, FlightListOrder, FlightListSort, FlightPhase } from "~/features/flight/model/flight.model";
import { useApi } from "~/shared/api/useApi";

const RECENT_FLIGHTS = 3;
const LATEST_CLOSED_FLIGHTS = 20;

type Response = {
  recentFlights: Flight[];
  closedFlights: Flight[];
  lastFlight: Flight | null;
  loading: boolean;
  failed: boolean;
};

export function useRecentFlights(): Response {
  const [closedFlights, setClosedFlights] = useState<Flight[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const { flightService } = useApi();

  const fetchRecentFlights = useCallback(async () => {
    setLoading(true);
    flightService
      .fetchAllFlights({
        captain: "me",
        phase: FlightPhase.Closed,
        sort: FlightListSort.ActualOnBlockTime,
        order: FlightListOrder.Descending,
        limit: LATEST_CLOSED_FLIGHTS,
      })
      .then((res) => {
        setClosedFlights(res.flights);
        setFailed(false);
      })
      .catch((err) => {
        console.error("Cannot fetch recent flights", err);
        setClosedFlights([]);
        setFailed(true);
      })
      .finally(() => setLoading(false));
  }, [flightService]);

  useEffect(() => {
    fetchRecentFlights();
  }, [fetchRecentFlights]);

  const recentFlights = useMemo(() => closedFlights.slice(0, RECENT_FLIGHTS), [closedFlights]);

  return { recentFlights, closedFlights, lastFlight: closedFlights[0] ?? null, loading, failed };
}
