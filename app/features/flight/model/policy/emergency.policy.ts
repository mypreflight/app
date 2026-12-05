import type { Emergency } from "~/features/emergency/model/emergency.model";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { isWithin } from "~/features/flight/model/policy/lifecycle.policy";

export function canDeclareEmergency(status: FlightStatus, activeEmergency: Emergency | null): boolean {
  return activeEmergency === null && isWithin(status, { from: FlightStatus.TaxiingOut, until: FlightStatus.OnBlock });
}
