import React from "react";
import { HiSearch } from "react-icons/hi";
import type { HistoryFilter, HistoryOperator } from "~/features/flight/model/flightHistory.model";
import { AirlineChip } from "~/features/operator/components/AirlineChip";

type Props = {
  operators: HistoryOperator[];
  filter: HistoryFilter;
  onChange: (filter: HistoryFilter) => void;
};

export function FlightHistoryFilters({ operators, filter, onChange }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <label className="flex h-10 items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 dark:border-gray-700 dark:bg-gray-800 dark:focus-within:border-indigo-400">
        <HiSearch aria-hidden={true} className="size-4 shrink-0 text-gray-500 dark:text-gray-400" />
        <span className="sr-only">Find a flight, airport or city</span>
        <input
          type="search"
          value={filter.query}
          maxLength={80}
          placeholder="Find a flight, airport or city"
          onChange={(event) => onChange({ ...filter, query: event.target.value })}
          className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-gray-900 outline-none placeholder:text-gray-500 focus:ring-0 dark:text-white dark:placeholder:text-gray-400"
        />
      </label>
      {operators.length > 1 && (
        <fieldset
          aria-label="Airline"
          className="-mx-4 m-0 flex min-w-0 border-0 p-0 gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <AirlineChip
            pressed={filter.operatorId === null}
            title="All airlines"
            operator={null}
            onClick={() => onChange({ ...filter, operatorId: null })}
          />
          {operators.map((operator) => {
            const pressed = filter.operatorId === operator.id;
            return (
              <AirlineChip
                key={operator.id}
                pressed={pressed}
                title={operator.shortName}
                operator={operator}
                onClick={() => onChange({ ...filter, operatorId: pressed ? null : operator.id })}
              />
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
