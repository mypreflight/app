import type { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";
import {
  type FlightLoadsheet,
  type Loadsheet,
  LoadsheetKind,
  type Loadsheets,
} from "~/features/flight/model/flight.model";
import { LoadsheetIssuer } from "~/features/flight/model/loadsheets.model";

const KILOGRAMS_PER_TONNE = 1000;

type Seats = {
  totalSeats: number;
  cabins: { cabin: CabinClass; seats: number }[];
};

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

export function loadsheetIssuer(loadsheet: FlightLoadsheet, pilotId: string | null): LoadsheetIssuer | null {
  if (loadsheet.issuedById === null) {
    return null;
  }

  return loadsheet.issuedById === pilotId ? LoadsheetIssuer.Pilot : LoadsheetIssuer.Operations;
}

export function seatedLoadsheet(loadsheet: Loadsheet, capacity: Seats | null): Loadsheet {
  if (capacity === null) {
    return loadsheet;
  }

  if (loadsheet.passengers > capacity.totalSeats) {
    return { ...loadsheet, passengers: capacity.totalSeats, passengersByCabin: null };
  }

  const split = loadsheet.passengersByCabin ?? null;
  const fits =
    split === null ||
    Object.entries(split).every(
      ([cabin, count]) => (count ?? 0) <= (capacity.cabins.find((entry) => entry.cabin === cabin)?.seats ?? 0),
    );

  return fits ? loadsheet : { ...loadsheet, passengersByCabin: null };
}

export function loadsheetPassengers(loadsheets: Loadsheets): number | null {
  return (loadsheets.final ?? loadsheets.preliminary)?.passengers ?? null;
}
