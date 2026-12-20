import type { ManagedAirport } from "~/features/airport/model/airport.model";
import { OsmImportState } from "~/features/airport/model/osmImport.model";

export function osmImportStateOf(
  airport: Pick<ManagedAirport, "awaitsOsmUpdate" | "osmUpdateFailure">,
): OsmImportState {
  const failed = Boolean(airport.osmUpdateFailure);

  if (airport.awaitsOsmUpdate) {
    return failed ? OsmImportState.Retrying : OsmImportState.Importing;
  }

  return failed ? OsmImportState.Failed : OsmImportState.Settled;
}
