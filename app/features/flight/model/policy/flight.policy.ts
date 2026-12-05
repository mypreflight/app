import { type Flight, FlightStatus, Tracking } from "~/features/flight/model/flight.model";
import { isWithin } from "~/features/flight/model/policy/lifecycle.policy";

export function canChangeServiceType(status: FlightStatus): boolean {
  return isWithin(status, { from: FlightStatus.Created, until: FlightStatus.Ready });
}

export function canReleaseFlight(status: FlightStatus, hasPreliminaryLoadsheet: boolean): boolean {
  return hasPreliminaryLoadsheet && isWithin(status, { from: FlightStatus.Created, until: FlightStatus.Ready });
}

export function canRemoveFlight(status: FlightStatus): boolean {
  return isWithin(status, { from: FlightStatus.Created, until: FlightStatus.Ready });
}

export function canChangeDepartureParkingPosition(status: FlightStatus): boolean {
  return isWithin(status, { from: FlightStatus.Created, until: FlightStatus.BoardingStarted });
}

export function canChangeDepartureRunway(status: FlightStatus): boolean {
  return isWithin(status, { from: FlightStatus.Created, until: FlightStatus.TaxiingOut });
}

export function canChangeArrivalRunway(status: FlightStatus): boolean {
  return isWithin(status, { from: FlightStatus.Created, until: FlightStatus.TaxiingIn });
}

export function canChangeArrivalParkingPosition(status: FlightStatus): boolean {
  return isWithin(status, { from: FlightStatus.Created, until: FlightStatus.OnBlock });
}

export function canReportFixFuel(status: FlightStatus): boolean {
  return isWithin(status, { from: FlightStatus.InCruise, until: FlightStatus.TaxiingIn });
}

export function canShareFlight(flight: Flight): boolean {
  return flight.tracking !== Tracking.Disabled;
}
