import { FlightStatus } from "~/features/flight/model/flight.model";
import { isWithin } from "~/features/flight/model/policy/lifecycle.policy";

export function canUpdatePreliminaryLoadsheet(status: FlightStatus): boolean {
  return isWithin(status, { from: FlightStatus.Created, until: FlightStatus.BoardingFinished });
}

export function isManifestRedrawnUnderCaptain(status: FlightStatus): boolean {
  return isWithin(status, { from: FlightStatus.CheckedIn, until: FlightStatus.BoardingFinished });
}
