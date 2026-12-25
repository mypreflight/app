import { OsmImportState } from "~/features/airport/model/osmImport.model";
import type { StatusTone } from "~/shared/ui/DataTable/dataTable.model";

type ImportLook = {
  label: string;
  tone: StatusTone;
};

export const IMPORT_LOOKS: Record<OsmImportState, ImportLook> = {
  [OsmImportState.Settled]: { label: "None waiting", tone: "hollow" },
  [OsmImportState.Importing]: { label: "Importing", tone: "indigo" },
  [OsmImportState.Retrying]: { label: "Trying again", tone: "indigo" },
  [OsmImportState.Failed]: { label: "Failed", tone: "amber" },
};
