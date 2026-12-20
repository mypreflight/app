import React, { useMemo } from "react";
import { LuPlane } from "react-icons/lu";
import { AircraftHistoryAirlineSection } from "~/features/aircraft/components/History/AircraftHistoryAirlineSection";
import { AircraftHistoryBand } from "~/features/aircraft/components/History/AircraftHistoryBand";
import { AircraftHistoryLoader } from "~/features/aircraft/components/History/AircraftHistoryLoader";
import { AircraftHistoryLoadFailed } from "~/features/aircraft/components/History/AircraftHistoryLoadFailed";
import {
  type AircraftHistoryEntry,
  type AircraftHistoryFilter,
  type AircraftHistoryStatus,
  NO_AIRCRAFT_HISTORY_FILTER,
} from "~/features/aircraft/model/aircraftHistory.model";
import {
  aircraftHistoryAirlines,
  aircraftHistoryOperators,
  aircraftHistoryTotals,
  filterAircraftHistory,
} from "~/features/aircraft/model/calculation/aircraftHistory.calculation";
import { NoFilterMatchesState } from "~/shared/ui/Filter/NoFilterMatchesState";
import { EmptyState } from "~/shared/ui/Layout/EmptyState";

type Props = {
  entries: AircraftHistoryEntry[];
  status: AircraftHistoryStatus;
  onRetry: () => void;
  filter: AircraftHistoryFilter;
  onFilterChange: (filter: AircraftHistoryFilter) => void;
};

export function AircraftHistoryList({ entries, status, onRetry, filter, onFilterChange }: Props) {
  const totals = useMemo(() => aircraftHistoryTotals(entries), [entries]);
  const operators = useMemo(() => aircraftHistoryOperators(entries), [entries]);
  const airlines = useMemo(() => aircraftHistoryAirlines(filterAircraftHistory(entries, filter)), [entries, filter]);

  if (status === "loading") {
    return <AircraftHistoryLoader />;
  }

  if (status === "failed") {
    return <AircraftHistoryLoadFailed title="Your aircraft history could not be loaded" onRetry={onRetry} />;
  }

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white py-7 dark:border-gray-800 dark:bg-gray-900">
        <EmptyState
          icon={LuPlane}
          tone="accent"
          title="No aircraft yet"
          description="Every aircraft you check in on gets a card here, once, however often you fly it."
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <AircraftHistoryBand totals={totals} operators={operators} filter={filter} onFilterChange={onFilterChange} />
      {airlines.length === 0 ? (
        <NoFilterMatchesState subject="aircraft" onClear={() => onFilterChange(NO_AIRCRAFT_HISTORY_FILTER)} />
      ) : (
        airlines.map((airline) => <AircraftHistoryAirlineSection key={airline.operator.id} airline={airline} />)
      )}
    </div>
  );
}
