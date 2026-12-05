import {
  type FlightLoadsheet,
  type Loadsheet,
  LoadsheetKind,
  type Loadsheets,
} from "~/features/flight/model/flight.model";

const KILOGRAMS_PER_TONNE = 1000;

export function takeoffFuelKg(loadsheet: Loadsheet): number {
  return Math.round((loadsheet.blockFuel - (loadsheet.fuel?.taxi ?? 0)) * KILOGRAMS_PER_TONNE);
}

export function latestLoadsheets(history: FlightLoadsheet[]): Loadsheets {
  const latestOf = (kind: LoadsheetKind) =>
    history.reduce<FlightLoadsheet | null>(
      (latest, loadsheet) =>
        loadsheet.kind !== kind || (latest !== null && latest.revision > loadsheet.revision) ? latest : loadsheet,
      null,
    );

  return {
    preliminary: latestOf(LoadsheetKind.Preliminary),
    final: latestOf(LoadsheetKind.Final),
  };
}

export function loadsheetPassengers(loadsheets: Loadsheets): number | null {
  return (loadsheets.final ?? loadsheets.preliminary)?.passengers ?? null;
}
