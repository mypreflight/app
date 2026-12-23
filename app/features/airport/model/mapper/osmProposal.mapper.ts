import { type OsmFieldChange, type OsmProposedChange, OsmResource } from "~/features/airport/model/airport.model";
import type { OsmValueView } from "~/features/airport/model/osmProposal.model";
import type { Coordinates } from "~/shared/models/coordinates";

const FIELD_LABEL_OVERRIDES: Record<string, string> = {
  displace: "Displaced threshold",
  gpu: "GPU",
  papis: "PAPIs",
  pca: "PCA",
  text: "Notes",
};

const FIELD_UNITS: Record<string, string> = {
  averageTaxiTime: "min",
  displace: "m",
  elevation: "m",
  length: "m",
  magneticHeading: "°",
  maxWingspan: "m",
  trueHeading: "°",
  width: "m",
};

export function osmChangeLabel({ resource, label }: OsmProposedChange): string {
  return resource === OsmResource.GroundDetail ? "Whole airport" : label;
}

export function osmChangeName(record: string, { resource, label }: OsmProposedChange): string {
  return resource === OsmResource.GroundDetail ? record : `${record} ${label}`;
}

export function isRedrawnInPlace({ current, proposed }: OsmFieldChange): boolean {
  return typeof current === "number" && current === proposed;
}

export function formatOsmFieldName(field: string): string {
  const override = FIELD_LABEL_OVERRIDES[field];
  if (override) {
    return override;
  }

  const spaced = field.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function osmFieldUnit(field: string): string | undefined {
  return FIELD_UNITS[field];
}

function isCoordinates(value: unknown): value is Coordinates {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Coordinates).latitude === "number" &&
    typeof (value as Coordinates).longitude === "number"
  );
}

export function classifyOsmValue(value: unknown): OsmValueView {
  if (value === null || value === undefined || value === "") {
    return { kind: "empty" };
  }

  if (typeof value === "number") {
    return { kind: "number", value };
  }

  if (typeof value === "string") {
    return { kind: "text", text: value };
  }

  if (isCoordinates(value)) {
    return { kind: "point", point: value };
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return { kind: "empty" };
    }
    if (value.every(isCoordinates)) {
      return { kind: "polygon", points: value };
    }
    return { kind: "codes", codes: value.map((item) => String(item)) };
  }

  return { kind: "text", text: JSON.stringify(value) };
}
