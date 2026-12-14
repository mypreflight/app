import type { Loadsheet, Loadsheets } from "~/features/flight/model/flight.model";

export enum LoadsheetIssuer {
  Operations = "operations",
  Pilot = "pilot",
}

export const NO_LOADSHEETS: Loadsheets = { preliminary: null, final: null };

export const EMPTY_LOADSHEET: Loadsheet = {
  flightCrew: { pilots: 0, reliefPilots: 0, cabinCrew: 0 },
  passengers: 0,
  zeroFuelWeight: 0,
  cargo: 0,
  payload: 0,
  blockFuel: 0,
  fuel: null,
};
