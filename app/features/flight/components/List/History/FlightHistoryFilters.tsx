import React from "react";
import { HiSearch } from "react-icons/hi";
import { twMerge } from "tailwind-merge";
import type { HistoryFilter, HistoryOperator } from "~/features/flight/model/flightHistory.model";
import { OperatorFin, operatorFinUrl } from "~/features/operator/components/OperatorFin";

type ChipProps = {
  pressed: boolean;
  title: string;
  operator: HistoryOperator | null;
  onClick: () => void;
};

function AirlineChip({ pressed, title, operator, onClick }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      title={title}
      onClick={onClick}
      className={twMerge(
        "inline-flex h-[30px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 motion-reduce:transition-none dark:focus-visible:ring-indigo-400",
        pressed
          ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200"
          : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-gray-600",
      )}
    >
      {operator !== null && operatorFinUrl(operator.icaoCode) !== undefined && (
        <span aria-hidden={true} className="flex h-3.5 w-4 items-center justify-center">
          <OperatorFin operator={operator} />
        </span>
      )}
      {operator === null ? "All" : operator.iataCode}
    </button>
  );
}

type Props = {
  operators: HistoryOperator[];
  filter: HistoryFilter;
  onChange: (filter: HistoryFilter) => void;
};

// The search over flight numbers, airports and cities, and a chip for each airline flown when there is more than one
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
