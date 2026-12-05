import { FlightStatus, type StatusWindow } from "~/features/flight/model/flight.model";

const LIFECYCLE: readonly FlightStatus[] = [
  FlightStatus.Created,
  FlightStatus.Ready,
  FlightStatus.CheckedIn,
  FlightStatus.BoardingStarted,
  FlightStatus.BoardingFinished,
  FlightStatus.TaxiingOut,
  FlightStatus.InCruise,
  FlightStatus.TaxiingIn,
  FlightStatus.OnBlock,
  FlightStatus.OffboardingStarted,
  FlightStatus.OffboardingFinished,
  FlightStatus.Closed,
];

function hasReached(status: FlightStatus, milestone: FlightStatus): boolean {
  return LIFECYCLE.indexOf(status) >= LIFECYCLE.indexOf(milestone);
}

export function isWithin(status: FlightStatus, window: StatusWindow): boolean {
  return hasReached(status, window.from) && !hasReached(status, window.until);
}
