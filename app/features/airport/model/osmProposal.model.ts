import { OsmChangeStatus, type OsmProposedChange, type OsmResource } from "~/features/airport/model/airport.model";
import type { Coordinates } from "~/shared/models/coordinates";

export const WRITING_STATUSES: OsmChangeStatus[] = [
  OsmChangeStatus.Added,
  OsmChangeStatus.Updated,
  OsmChangeStatus.Removed,
];

export type OsmResourceGroup = {
  resource: OsmResource;
  changes: OsmProposedChange[];
  writingCount: number;
};

export type OsmValueView =
  | { kind: "empty" }
  | { kind: "text"; text: string }
  | { kind: "number"; value: number }
  | { kind: "point"; point: Coordinates }
  | { kind: "polygon"; points: Coordinates[] }
  | { kind: "codes"; codes: string[] };
