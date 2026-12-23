import {
  type AirportDataChange,
  DataChangeKind,
  type DataRecordChange,
  type DataRecordGroup,
} from "~/features/airport/model/dataChange.model";

const IMPORTS = [DataChangeKind.OsmReview, DataChangeKind.OsmImport, DataChangeKind.GroundDetailImport];

export function isImport({ kind }: AirportDataChange): boolean {
  return IMPORTS.includes(kind);
}

export function hasDetails({ records }: AirportDataChange): boolean {
  return records.length > 1 || records.some(({ fields }) => fields.length > 0);
}

export function groupRecords(records: DataRecordChange[]): DataRecordGroup[] {
  const groups = new Map<string, DataRecordGroup>();

  for (const record of records) {
    const { resource, outcome } = record;
    const key = `${resource}:${outcome}`;
    const group = groups.get(key);

    if (group === undefined) {
      groups.set(key, { resource, outcome, records: [record] });
    } else {
      group.records.push(record);
    }
  }

  return [...groups.values()];
}
