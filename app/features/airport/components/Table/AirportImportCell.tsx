import React from "react";
import { IMPORT_LOOKS } from "~/features/airport/components/Table/airportImport";
import type { ListedAirport } from "~/features/airport/model/airport.model";
import { osmImportStateOf } from "~/features/airport/model/calculation/osmImport.calculation";
import { OsmImportState } from "~/features/airport/model/osmImport.model";
import { StatusDot } from "~/shared/ui/DataTable/StatusDot";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

type Props = {
  airport: Pick<ListedAirport, "awaitsOsmUpdate" | "osmUpdateFailure">;
};

export function AirportImportCell({ airport }: Props) {
  const state = osmImportStateOf(airport);
  const { label, tone } = IMPORT_LOOKS[state];

  if (state === OsmImportState.Settled) {
    return <span className="text-gray-500 dark:text-gray-400">{label}</span>;
  }

  return (
    <span className="block min-w-0">
      <span className="flex items-center gap-2 text-gray-900 dark:text-white">
        <StatusDot tone={tone} />
        {label}
      </span>
      <span className="ms-4 block truncate text-xs/4 text-gray-500 dark:text-gray-400">
        {state === OsmImportState.Importing && "Reading OpenStreetMap"}
        {state === OsmImportState.Retrying && "OpenStreetMap was unavailable"}
        {state === OsmImportState.Failed && airport.osmUpdateFailure !== null && (
          <>
            Last tried <span className="font-mono">{dateToIcaoDate(new Date(airport.osmUpdateFailure.failedAt))}</span>
          </>
        )}
      </span>
    </span>
  );
}
