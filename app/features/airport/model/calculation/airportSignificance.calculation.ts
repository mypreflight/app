import { AerodromeType, type AirportMarker } from "~/features/airport/model/airport.model";

/** The most significant first. An airport without a type comes last. */
const AERODROME_TYPES = [
  AerodromeType.InternationalHub,
  AerodromeType.Commercial,
  AerodromeType.Local,
  AerodromeType.Business,
];

function significanceRank({ aerodromeType }: AirportMarker): number {
  const rank = AERODROME_TYPES.findIndex((type) => type === aerodromeType);

  return rank === -1 ? AERODROME_TYPES.length : rank;
}

/** The most significant airport first: by type, then by passengers. */
export function bySignificance(a: AirportMarker, b: AirportMarker): number {
  return (
    significanceRank(a) - significanceRank(b) ||
    (b.annualPassengers?.count ?? 0) - (a.annualPassengers?.count ?? 0) ||
    (a.icaoCode < b.icaoCode ? -1 : 1)
  );
}
