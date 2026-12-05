import type { Diversion } from "~/features/diversion/model/diversion.model";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { isWithin } from "~/features/flight/model/policy/lifecycle.policy";

export function canReportDiversion(status: FlightStatus, diversion: Diversion | null): boolean {
  return diversion === null && isWithin(status, { from: FlightStatus.TaxiingOut, until: FlightStatus.TaxiingIn });
}
