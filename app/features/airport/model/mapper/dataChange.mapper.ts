import { translateAerodromeType } from "~/features/airport/i18n";
import { AerodromeType, OsmPullFailureReason, OsmResource } from "~/features/airport/model/airport.model";
import { groupRecords, isImport } from "~/features/airport/model/calculation/dataChange.calculation";
import {
  type AirportDataChange,
  DataChangeKind,
  type DataFieldValue,
  type DataRecordChange,
  type DataRecordGroup,
  DataRecordOutcome,
} from "~/features/airport/model/dataChange.model";
import { formatOsmFieldName } from "~/features/airport/model/mapper/osmProposal.mapper";
import { translateGroundSection } from "~/features/ground-detail/i18n";

const FIELD_LABELS: Record<string, string> = {
  aerodromeType: "Airport type",
  annualPassengers: "Passengers a year",
  annualPassengersSource: "Passenger count source",
  annualPassengersYear: "Passenger count year",
  coordinates: "Position",
  operatorCodes: "Operators",
  parkingPositionId: "Parking stand",
  shape: "Outline",
  terminalId: "Terminal",
};

export function dataFieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? formatOsmFieldName(field);
}

function isAerodromeType(value: DataFieldValue): value is AerodromeType {
  return Object.values<DataFieldValue>(AerodromeType).includes(value);
}

/** The value as the history shows it: a type by its name, and a year without a thousands separator. */
export function dataFieldValue(field: string, value: DataFieldValue): DataFieldValue {
  if (field === "aerodromeType" && isAerodromeType(value)) {
    return translateAerodromeType(value);
  }

  return field === "annualPassengersYear" && value !== null ? String(value) : value;
}

export function describeOutcome(outcome: DataRecordOutcome): string {
  switch (outcome) {
    case DataRecordOutcome.Added:
      return "added";
    case DataRecordOutcome.Updated:
      return "updated";
    case DataRecordOutcome.Removed:
      return "removed";
    case DataRecordOutcome.Failed:
      return "not written";
  }
}

export function dataResourceName(resource: OsmResource, isPlural: boolean): string {
  switch (resource) {
    case OsmResource.Airport:
      return "Airport";
    case OsmResource.Runway:
      return isPlural ? "Runways" : "Runway";
    case OsmResource.Terminal:
      return isPlural ? "Terminals" : "Terminal";
    case OsmResource.ParkingPosition:
      return isPlural ? "Parking stands" : "Parking stand";
    case OsmResource.Gate:
      return isPlural ? "Gates" : "Gate";
    case OsmResource.GroundDetail:
      return "Ground detail";
  }
}

export function dataRecordName({ resource, section, label }: DataRecordChange): string {
  const name = section === null ? dataResourceName(resource, false) : translateGroundSection(section);

  return label === null ? name : `${name} ${label}`;
}

function isWhole(resource: OsmResource): boolean {
  return resource === OsmResource.Airport || resource === OsmResource.GroundDetail;
}

function describeGroup({ resource, outcome, records }: DataRecordGroup): string {
  const did = describeOutcome(outcome);

  if (records.length === 1) {
    return `${dataRecordName(records[0])} ${did}`;
  }

  const name = dataResourceName(resource, true);

  return isWhole(resource) ? `${name} ${did}` : `${records.length} ${name.toLowerCase()} ${did}`;
}

function describeFailure(failure: OsmPullFailureReason): string {
  switch (failure) {
    case OsmPullFailureReason.AerodromeNotFound:
      return "OpenStreetMap has no airport under this ICAO code";
    case OsmPullFailureReason.TooLarge:
      return "OpenStreetMap holds too much data for this airport to read at once";
    case OsmPullFailureReason.Unavailable:
      return "OpenStreetMap could not be reached";
  }
}

export function dataChangeTitle({ kind, failure }: AirportDataChange): string {
  const failed = failure === null ? "" : " failed";

  switch (kind) {
    case DataChangeKind.Created:
      return "Airport created";
    case DataChangeKind.CreatedFromSkylink:
      return "Airport created from SkyLink";
    case DataChangeKind.Edited:
      return "Edited by hand";
    case DataChangeKind.CrewProposal:
      return "Crew proposal accepted";
    case DataChangeKind.GsxProposal:
      return "GSX proposal accepted";
    case DataChangeKind.OsmReview:
      return "OpenStreetMap import, reviewed";
    case DataChangeKind.OsmImport:
      return `OpenStreetMap import in the background${failed}`;
    case DataChangeKind.GroundDetailImport:
      return `Ground detail import${failed}`;
  }
}

export function dataChangeSummary(change: AirportDataChange): string | null {
  const { kind, failure, records } = change;

  if (failure !== null) {
    return describeFailure(failure);
  }

  if (kind === DataChangeKind.Created || kind === DataChangeKind.CreatedFromSkylink) {
    return null;
  }

  return records.length === 0 ? "Nothing new was found" : groupRecords(records).map(describeGroup).join(", ");
}

export function importerNote(change: AirportDataChange): string | null {
  if (!isImport(change) || change.failure !== null) {
    return null;
  }

  return change.readerVersion === null ? "Importer version not recorded" : `Importer ${change.readerVersion}`;
}
