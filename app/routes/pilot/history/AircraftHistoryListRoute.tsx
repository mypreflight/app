import React, { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";
import { AircraftHistoryList } from "~/features/aircraft/components/History/AircraftHistoryList";
import { useAircraftHistory } from "~/features/aircraft/hooks/useAircraftHistory";
import type { AircraftHistoryFilter } from "~/features/aircraft/model/aircraftHistory.model";
import {
  aircraftHistoryFilterFromSearch,
  aircraftHistorySearch,
} from "~/features/aircraft/model/mapper/aircraftHistory.mapper";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

export default function AircraftHistoryListRoute() {
  usePageTitle("Aircraft history");

  const { entries, status, retry } = useAircraftHistory();
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = useMemo(() => aircraftHistoryFilterFromSearch(searchParams), [searchParams]);
  const changeFilter = useCallback(
    (next: AircraftHistoryFilter) => setSearchParams(aircraftHistorySearch(next), { replace: true }),
    [setSearchParams],
  );

  return (
    <>
      <PageHeader title="Aircraft history" />
      <div className="pb-8">
        <AircraftHistoryList
          entries={entries}
          status={status}
          onRetry={retry}
          filter={filter}
          onFilterChange={changeFilter}
        />
      </div>
    </>
  );
}
