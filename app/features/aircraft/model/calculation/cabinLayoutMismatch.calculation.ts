import type { Aircraft } from "~/features/aircraft/model/aircraft.model";
import type { CabinLayoutDisagreement } from "~/features/aircraft/model/cabinLayoutMismatch.model";

export function isCabinLayoutMismatched(aircraft: Aircraft): boolean {
  return aircraft.cabinLayout?.mismatched === true;
}

export function cabinLayoutDisagreements(aircraft: Aircraft, airlineIata: string): CabinLayoutDisagreement[] {
  const layout = aircraft.cabinLayout;

  if (layout === null || !layout.mismatched) {
    return [];
  }

  const disagreements: CabinLayoutDisagreement[] = [];

  if (layout.airlineIata !== airlineIata) {
    disagreements.push({ kind: "airline", layout: layout.airlineIata, aircraft: airlineIata });
  }

  const iataType = aircraft.airframe.iataType;

  if (iataType === null || layout.aircraftIata !== iataType) {
    disagreements.push({ kind: "aircraftType", layout: layout.aircraftIata, aircraft: iataType });
  }

  return disagreements;
}
