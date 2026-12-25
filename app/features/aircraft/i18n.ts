import { AircraftState } from "~/features/aircraft/model/aircraft.model";

const aircraftStateLabels: Record<AircraftState, string> = {
  [AircraftState.Idle]: "Idle",
  [AircraftState.Planned]: "Planned",
  [AircraftState.CheckedIn]: "Checked in",
  [AircraftState.Cruise]: "In cruise",
};

export function translateAircraftState(state: AircraftState): string {
  return aircraftStateLabels[state] ?? state;
}
