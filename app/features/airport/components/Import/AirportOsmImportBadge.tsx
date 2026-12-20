import React from "react";
import type { IconType } from "react-icons";
import { LuCloudDownload, LuCloudOff } from "react-icons/lu";
import type { ManagedAirport } from "~/features/airport/model/airport.model";
import { osmImportStateOf } from "~/features/airport/model/calculation/osmImport.calculation";
import { OsmImportState } from "~/features/airport/model/osmImport.model";

type Props = {
  airport: Pick<ManagedAirport, "awaitsOsmUpdate" | "osmUpdateFailure">;
};

type BadgeLook = {
  label: string;
  icon: IconType;
  className: string;
};

const QUIET = "text-gray-600 dark:text-gray-300";
const WARNING = "text-amber-700 dark:text-amber-300";

const looks: Record<Exclude<OsmImportState, OsmImportState.Settled>, BadgeLook> = {
  [OsmImportState.Importing]: { label: "Importing", icon: LuCloudDownload, className: QUIET },
  [OsmImportState.Retrying]: { label: "Retrying import", icon: LuCloudOff, className: WARNING },
  [OsmImportState.Failed]: { label: "Import failed", icon: LuCloudOff, className: WARNING },
};

export function AirportOsmImportBadge({ airport }: Props) {
  const state = osmImportStateOf(airport);
  if (state === OsmImportState.Settled) {
    return null;
  }

  const { label, icon: Icon, className } = looks[state];

  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${className}`}>
      <Icon className="size-3.5" aria-hidden={true} />
      {label}
    </span>
  );
}
