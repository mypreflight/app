import { useCallback, useEffect, useState } from "react";
import { useDataRefresh } from "~/app-state/useDataRefresh";
import type { FlightPhase } from "~/features/flight/model/flight.model";
import type { FlightListQuery, FlightPage } from "~/features/flight/model/flightListQuery.model";
import {
  countFlightFilters,
  toFlightPageParams,
  toFlightTotalParams,
} from "~/features/flight/model/mapper/flightListQuery.mapper";
import { useApi } from "~/shared/api/useApi";

type FlightPageState = {
  result: FlightPage | null;
  total: number;
  isLoading: boolean;
  hasFailed: boolean;
  retry: () => void;
};

export function useFlightPage(phase: FlightPhase, query: FlightListQuery, page: number): FlightPageState {
  const { flightService } = useApi();
  const { markRefreshed } = useDataRefresh();
  const [result, setResult] = useState<FlightPage | null>(null);
  const [unfilteredTotal, setUnfilteredTotal] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasFailed, setHasFailed] = useState(false);
  const isFiltered = countFlightFilters(query) > 0;
  const request = toFlightPageParams(phase, query, page).toString();
  const needsTotal = isFiltered && unfilteredTotal === null;

  const load = useCallback(() => {
    let isStale = false;
    setIsLoading(true);
    setHasFailed(false);
    flightService
      .fetchFlightPage(new URLSearchParams(request))
      .then((loaded) => {
        if (isStale) return;
        setResult(loaded);
        if (!isFiltered) setUnfilteredTotal(loaded.totalCount);
        markRefreshed();
      })
      .catch((error: unknown) => {
        if (isStale) return;
        console.error("Failed to load flights", error);
        setHasFailed(true);
      })
      .finally(() => {
        if (!isStale) setIsLoading(false);
      });

    return () => {
      isStale = true;
    };
  }, [flightService, markRefreshed, request, isFiltered]);

  useEffect(() => load(), [load]);

  useEffect(() => {
    if (!needsTotal) return;

    let isStale = false;
    flightService
      .fetchFlightPage(toFlightTotalParams(phase))
      .then(({ totalCount }) => {
        if (!isStale) setUnfilteredTotal(totalCount);
      })
      .catch((error: unknown) => console.error("Failed to count flights", error));

    return () => {
      isStale = true;
    };
  }, [flightService, phase, needsTotal]);

  return { result, total: unfilteredTotal ?? result?.totalCount ?? 0, isLoading, hasFailed, retry: load };
}
