import React, { type KeyboardEvent, useId } from "react";
import { HiSearch } from "react-icons/hi";
import { twMerge } from "tailwind-merge";
import type { AircraftHistoryFilter, AircraftHistoryTotals } from "~/features/aircraft/model/aircraftHistory.model";
import type { HistoryOperator } from "~/features/flight/model/flightHistory.model";
import { AirlineChip } from "~/features/operator/components/AirlineChip";
import { skyPhaseAt } from "~/shared/lib/skyPhase";
import { formatDuration } from "~/shared/lib/time";
import { HERO_FIGURE, ON_SKY_MUTED } from "~/shared/ui/Layout/skyBandLayout";

type Props = {
  totals: AircraftHistoryTotals;
  operators: HistoryOperator[];
  filter: AircraftHistoryFilter;
  onFilterChange: (filter: AircraftHistoryFilter) => void;
};

type TotalProps = {
  label: string;
  value: string;
};

function Total({ label, value }: TotalProps) {
  return (
    <div className="flex flex-col border-s border-indigo-900/15 px-5 first:border-s-0 first:ps-0 dark:border-indigo-200/20 max-sm:border-s-0 max-sm:px-0">
      <dt className={twMerge("order-last text-xs", ON_SKY_MUTED)}>{label}</dt>
      <dd className={twMerge(HERO_FIGURE, "text-2xl max-sm:text-lg")}>{value}</dd>
    </div>
  );
}

function localTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function AircraftHistoryBand({ totals, operators, filter, onFilterChange }: Props) {
  const titleId = useId();

  const clearOnEscape = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && filter.query !== "") {
      event.preventDefault();
      onFilterChange({ ...filter, query: "" });
    }
  };

  return (
    <section
      aria-labelledby={titleId}
      data-sky={skyPhaseAt(localTimezone())}
      className="sky-band @container/band relative isolate overflow-hidden rounded-2xl border border-indigo-300/60 px-8 pb-6 pt-6 max-sm:px-5 max-sm:pb-5 max-sm:pt-5 dark:border-indigo-300/20"
    >
      <div
        aria-hidden={true}
        className="sky-band-clouds start-[27rem]! end-[22rem]! bottom-1 @max-[60rem]/band:hidden"
      />
      <div className="flex flex-col gap-6 max-sm:gap-4 @min-[60rem]/band:flex-row @min-[60rem]/band:items-start @min-[60rem]/band:justify-between">
        <div className="flex min-w-0 flex-col">
          <h2
            id={titleId}
            className="text-3xl font-bold tracking-tight text-balance text-gray-900 max-sm:sr-only dark:text-white"
          >
            The aircraft you’ve flown
          </h2>
          <p className={twMerge("mt-1 text-sm max-sm:hidden", ON_SKY_MUTED)}>
            Each airframe once, by airline, with where it stands now.
          </p>
          <dl className="mt-5 flex flex-wrap gap-y-3 max-sm:mt-0 max-sm:flex-nowrap max-sm:justify-between max-sm:gap-x-3">
            <Total label={totals.airframes === 1 ? "Airframe" : "Airframes"} value={String(totals.airframes)} />
            <Total label={totals.types === 1 ? "Type" : "Types"} value={String(totals.types)} />
            <Total label={totals.airlines === 1 ? "Airline" : "Airlines"} value={String(totals.airlines)} />
            <Total label="Block time" value={formatDuration(totals.blockMinutes)} />
          </dl>
        </div>

        <div className="flex w-full min-w-0 flex-col gap-3 @min-[60rem]/band:w-96">
          <label className="flex h-10 items-center gap-2 rounded-lg border border-white/70 bg-white px-3 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 dark:border-gray-700 dark:bg-gray-900 dark:focus-within:border-indigo-400">
            <HiSearch aria-hidden={true} className="size-4 shrink-0 text-gray-500 dark:text-gray-400" />
            <span className="sr-only">Find an aircraft</span>
            <input
              type="search"
              value={filter.query}
              maxLength={80}
              autoComplete="off"
              placeholder="Registration, type, airline or airport"
              onChange={(event) => onFilterChange({ ...filter, query: event.target.value })}
              onKeyDown={clearOnEscape}
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-gray-900 outline-none placeholder:text-gray-500 focus:ring-0 dark:text-white dark:placeholder:text-gray-400"
            />
          </label>
          {operators.length > 1 && (
            <fieldset
              aria-label="Airline"
              className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0 max-sm:-mx-5 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-5 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden"
            >
              <AirlineChip
                pressed={filter.airline === null}
                title="All airlines"
                operator={null}
                onClick={() => onFilterChange({ ...filter, airline: null })}
              />
              {operators.map((operator) => {
                const pressed = filter.airline === operator.icaoCode;
                return (
                  <AirlineChip
                    key={operator.id}
                    pressed={pressed}
                    title={operator.shortName}
                    operator={operator}
                    onClick={() => onFilterChange({ ...filter, airline: pressed ? null : operator.icaoCode })}
                  />
                );
              })}
            </fieldset>
          )}
        </div>
      </div>
    </section>
  );
}
