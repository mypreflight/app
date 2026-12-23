import type { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";
import type { FlightLoadsheet, Loadsheet, Loadsheets } from "~/features/flight/model/flight.model";
import { LoadsheetIssuer } from "~/features/flight/model/loadsheets.model";

const KILOGRAMS_PER_TONNE = 1000;
const SAME_TONNES = 0.005;

type Seats = {
  totalSeats: number;
  cabins: { cabin: CabinClass; seats: number }[];
};

export function takeoffFuelKg(loadsheet: Loadsheet): number {
  return Math.round((loadsheet.blockFuel - (loadsheet.fuel?.taxi ?? 0)) * KILOGRAMS_PER_TONNE);
}

function latestOf(history: FlightLoadsheet[]): FlightLoadsheet | null {
  return history.reduce<FlightLoadsheet | null>(
    (latest, loadsheet) => (latest !== null && latest.revision > loadsheet.revision ? latest : loadsheet),
    null,
  );
}

function issuedBeforeBoardingFinished(loadsheet: FlightLoadsheet): boolean {
  return loadsheet.finalisedAt === null || loadsheet.issuedAt < loadsheet.finalisedAt;
}

export function latestLoadsheets(history: FlightLoadsheet[]): Loadsheets {
  return {
    preliminary: latestOf(history.filter(issuedBeforeBoardingFinished)),
    final: latestOf(history.filter((loadsheet) => loadsheet.isFinal)),
  };
}

export function finalisedAt(loadsheet: FlightLoadsheet): Date {
  return loadsheet.finalisedAt ?? loadsheet.issuedAt;
}

export function loadsheetIssuer(loadsheet: FlightLoadsheet, pilotId: string | null): LoadsheetIssuer | null {
  if (loadsheet.issuedById === null) {
    return null;
  }

  return loadsheet.issuedById === pilotId ? LoadsheetIssuer.Pilot : LoadsheetIssuer.Operations;
}

export function shownLoadsheetIssuer(
  loadsheet: FlightLoadsheet,
  isFinal: boolean,
  pilotId: string | null,
): LoadsheetIssuer | null {
  return isFinal || loadsheet.flightPlanRelease !== null ? loadsheetIssuer(loadsheet, pilotId) : null;
}

export type SeatOverflow = {
  cabin: CabinClass | null;
  passengers: number;
  seats: number;
};

export function seatOverflow(loadsheet: Loadsheet, capacity: Seats | null): SeatOverflow | null {
  if (capacity === null) {
    return null;
  }

  if (loadsheet.passengers > capacity.totalSeats) {
    return { cabin: null, passengers: loadsheet.passengers, seats: capacity.totalSeats };
  }

  for (const [cabin, passengers = 0] of Object.entries(loadsheet.passengersByCabin ?? {})) {
    const seats = capacity.cabins.find((entry) => entry.cabin === cabin)?.seats ?? 0;

    if (passengers > seats) {
      return { cabin: cabin as CabinClass, passengers, seats };
    }
  }

  return null;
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

type Weight = "zeroFuelWeight" | "payload" | "cargo" | "blockFuel";

export function weightChange(weight: Weight, final: Loadsheet, preliminary: Loadsheet | null): number | null {
  if (preliminary === null) {
    return null;
  }

  const change = final[weight] - preliminary[weight];

  return Math.abs(change) < SAME_TONNES ? 0 : change;
}
