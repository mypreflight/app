import React from "react";
import { HiArrowNarrowRight } from "react-icons/hi";
import { OsmValue } from "~/features/airport/components/Enrichment/OsmValue";
import { groupRecords } from "~/features/airport/model/calculation/dataChange.calculation";
import {
  type DataFieldChange,
  type DataRecordChange,
  type DataRecordGroup,
  DataRecordOutcome,
  RECORD_NAMES_SHOWN,
} from "~/features/airport/model/dataChange.model";
import {
  dataFieldLabel,
  dataFieldValue,
  dataRecordName,
  dataResourceName,
  describeOutcome,
} from "~/features/airport/model/mapper/dataChange.mapper";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

type FieldProps = {
  change: DataFieldChange;
};

function FieldChange({ change }: FieldProps) {
  const { field, before, after } = change;

  return (
    <li>
      <FigureLabel>{dataFieldLabel(field)}</FigureLabel>
      <span className="flex flex-wrap items-baseline gap-x-2 text-sm">
        {before === null && after === null ? (
          <span className="text-gray-700 dark:text-gray-200">Changed</span>
        ) : (
          <>
            <OsmValue field={field} value={dataFieldValue(field, before)} />
            <HiArrowNarrowRight className="size-3.5 shrink-0 text-gray-500 dark:text-gray-400" aria-hidden={true} />
            <OsmValue field={field} value={dataFieldValue(field, after)} />
          </>
        )}
      </span>
    </li>
  );
}

type RecordProps = {
  record: DataRecordChange;
};

function UpdatedRecord({ record }: RecordProps) {
  return (
    <li>
      <p className="text-sm font-semibold text-gray-900 dark:text-white">{dataRecordName(record)}</p>
      <ul className="mt-1 flex flex-wrap gap-x-6 gap-y-2">
        {record.fields.map((change) => (
          <FieldChange key={change.field} change={change} />
        ))}
      </ul>
    </li>
  );
}

type GroupProps = {
  group: DataRecordGroup;
};

function RecordNames({ group }: GroupProps) {
  const { resource, outcome, records } = group;
  const names = records.flatMap(({ label }) => (label === null ? [] : [label]));
  const hidden = names.length - RECORD_NAMES_SHOWN;

  return (
    <li>
      <p className="text-sm font-semibold text-gray-900 dark:text-white">
        {dataResourceName(resource, records.length > 1)} {describeOutcome(outcome)}
      </p>
      {names.length > 0 && (
        <p className="mt-1 text-sm text-gray-700 dark:text-gray-200">
          <span className="font-mono">{names.slice(0, RECORD_NAMES_SHOWN).join(", ")}</span>
          {hidden > 0 && ` and ${hidden} more`}
        </p>
      )}
    </li>
  );
}

type Props = {
  records: DataRecordChange[];
};

export function DataRecordDetails({ records }: Props) {
  return (
    <ul className="space-y-3">
      {groupRecords(records).flatMap((group) =>
        group.outcome === DataRecordOutcome.Updated
          ? group.records.map((record) => (
              <UpdatedRecord key={`${record.resource}:${record.label}:${record.fields[0]?.field}`} record={record} />
            ))
          : [<RecordNames key={`${group.resource}:${group.outcome}`} group={group} />],
      )}
    </ul>
  );
}
