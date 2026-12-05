import type { CabinLayoutDisagreement } from "~/features/aircraft/model/cabinLayoutMismatch.model";

export function describeDisagreements(disagreements: CabinLayoutDisagreement[]): string {
  return disagreements.length === 0
    ? "the catalogue reports it as drawn for another aircraft"
    : disagreements.map(describeDisagreement).join(", and ");
}

export function describeDisagreement(disagreement: CabinLayoutDisagreement): string {
  if (disagreement.kind === "airline") {
    return `it is ${disagreement.layout}'s cabin, not ${disagreement.aircraft}'s`;
  }

  return disagreement.aircraft === null
    ? `it is drawn for ${disagreement.layout}, and this airframe publishes no IATA type code`
    : `it is drawn for ${disagreement.layout}, not ${disagreement.aircraft}`;
}
