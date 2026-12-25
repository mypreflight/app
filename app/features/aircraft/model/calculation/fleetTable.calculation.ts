import { type Aircraft, AircraftState } from "~/features/aircraft/model/aircraft.model";
import { CabinFit } from "~/features/aircraft/model/cabinFit.model";
import { anyOfFilter, type TableFilter, textFilter } from "~/shared/lib/tableFilters";
import type { StatusTone } from "~/shared/ui/DataTable/dataTable.model";

const TONES: Record<AircraftState, StatusTone> = {
  [AircraftState.Idle]: "gray",
  [AircraftState.Planned]: "indigo",
  [AircraftState.CheckedIn]: "indigo",
  [AircraftState.Cruise]: "sky",
};

export function aircraftToneOf(state: AircraftState): StatusTone {
  return TONES[state];
}

export function cabinFitOf({ cabinLayout }: Aircraft): CabinFit {
  if (cabinLayout === null) return CabinFit.None;

  return cabinLayout.mismatched ? CabinFit.OtherType : CabinFit.Fits;
}

export function byTypeAndRegistration(left: Aircraft, right: Aircraft): number {
  return left.airframe.type.localeCompare(right.airframe.type) || left.registration.localeCompare(right.registration);
}

export const FLEET_FILTERS: TableFilter<Aircraft>[] = [
  textFilter("search", ({ registration, livery, selcal, isConfirmed }) => [
    registration,
    livery,
    selcal,
    isConfirmed ? null : "unconfirmed",
  ]),
  anyOfFilter("type", ({ airframe }) => [airframe.type]),
  anyOfFilter("state", ({ currentState }) => [currentState]),
  anyOfFilter("airport", ({ lastAirport }) => (lastAirport === null ? [] : [lastAirport.id])),
  anyOfFilter("cabin", (aircraft) => [cabinFitOf(aircraft)]),
];
