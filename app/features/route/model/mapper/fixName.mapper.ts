import { isPseudoFix } from "~/features/route/model/calculation/fixName.calculation";

export function pseudoFixName(name: string): string {
  return `(${name})`;
}

export function fixName(ident: string): string {
  return isPseudoFix(ident) ? pseudoFixName(ident) : ident;
}

export function airportFixName(icao: string, runway: string | null): string {
  return runway === null ? icao : `${icao}${runway}`;
}
