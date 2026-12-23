import type { OsmPullFailureReason, OsmResource } from "~/features/airport/model/airport.model";
import type { GroundSection } from "~/features/ground-detail/model/groundDetail.model";

export enum DataChangeKind {
  Created = "created",
  CreatedFromSkylink = "created_from_skylink",
  Edited = "edited",
  CrewProposal = "crew_proposal",
  GsxProposal = "gsx_proposal",
  OsmReview = "osm_review",
  OsmImport = "osm_import",
  GroundDetailImport = "ground_detail_import",
}

export enum DataRecordOutcome {
  Added = "added",
  Updated = "updated",
  Removed = "removed",
  Failed = "failed",
}

export type DataFieldValue = string | number | boolean | null;

export type DataFieldChange = {
  field: string;
  before: DataFieldValue;
  after: DataFieldValue;
};

export type DataRecordChange = {
  resource: OsmResource;
  section: GroundSection | null;
  label: string | null;
  outcome: DataRecordOutcome;
  fields: DataFieldChange[];
};

export type DataChangeAuthor = {
  id: string;
  name: string;
};

export type AirportDataChange = {
  id: string;
  kind: DataChangeKind;
  changedAt: string;
  changedBy: DataChangeAuthor | null;
  readerVersion: string | null;
  failure: OsmPullFailureReason | null;
  records: DataRecordChange[];
};

export type DataRecordGroup = {
  resource: OsmResource;
  outcome: DataRecordOutcome;
  records: DataRecordChange[];
};

export const RECORD_NAMES_SHOWN = 40;
