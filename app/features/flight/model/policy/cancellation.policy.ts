import { FlightStatus } from "~/features/flight/model/flight.model";
import { isWithin } from "~/features/flight/model/policy/lifecycle.policy";
import { type User, UserRole } from "~/features/user/model/user.model";

export function canCancelFlight(status: FlightStatus): boolean {
  return isWithin(status, { from: FlightStatus.CheckedIn, until: FlightStatus.TaxiingIn });
}

export function mayCancelFlight(captainId: string | null, user: Pick<User, "id" | "role"> | null): boolean {
  if (user === null) {
    return false;
  }

  return user.role === UserRole.Operations || (captainId !== null && captainId === user.id);
}
