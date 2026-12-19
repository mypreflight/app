import { TextInput } from "flowbite-react";
import React, { type KeyboardEvent, useId } from "react";
import { FaMagnifyingGlass } from "react-icons/fa6";
import { twMerge } from "tailwind-merge";
import { skyPhaseAt } from "~/shared/lib/skyPhase";
import { ON_SKY_MUTED } from "~/shared/ui/Layout/skyBandLayout";

type Props = {
  query: string;
  onQueryChange: (query: string) => void;
  total: number;
  skyTimezone: string | null;
};

function localTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function LibrarySearchBand({ query, onQueryChange, total, skyTimezone }: Props) {
  const titleId = useId();

  const clearOnEscape = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && query !== "") {
      event.preventDefault();
      onQueryChange("");
    }
  };

  return (
    <section
      aria-labelledby={titleId}
      data-sky={skyPhaseAt(skyTimezone ?? localTimezone())}
      className="sky-band @container/band relative isolate overflow-hidden rounded-2xl border border-indigo-300/60 px-10 pb-9 pt-8 max-sm:px-5 max-sm:pb-7 max-sm:pt-6 dark:border-indigo-300/20"
    >
      <div aria-hidden={true} className="sky-band-clouds start-[39rem]! bottom-3 @max-[54rem]/band:hidden" />
      <div className="flex max-w-xl flex-col">
        <h2 id={titleId} className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          Find an airport
        </h2>
        <p className={twMerge("mt-1.5 text-sm", ON_SKY_MUTED)}>
          Search all {total.toLocaleString("en-US")} airports by name, city, IATA or ICAO code.
        </p>
        <TextInput
          className="mt-5"
          type="search"
          icon={FaMagnifyingGlass}
          sizing="lg"
          placeholder="Name, city, IATA or ICAO"
          aria-label="Search airports"
          autoComplete="off"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={clearOnEscape}
        />
      </div>
    </section>
  );
}
