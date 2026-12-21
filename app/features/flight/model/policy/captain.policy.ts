import { FlightStatus } from "~/features/flight/model/flight.model";
import { isWithin } from "~/features/flight/model/policy/lifecycle.policy";

export function canAssignCaptain(status: FlightStatus): boolean {
  return isWithin(status, { from: FlightStatus.Ready, until: FlightStatus.CheckedIn });
}

// Only the captain Operations released the flight to can check in; a flight released before captains were
// assigned waits for Operations to give it one.
export function mayCheckIn(captainId: string | null, userId: string | null): boolean {
  return captainId !== null && captainId === userId;
}
