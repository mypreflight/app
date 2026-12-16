import {
  type FlightEvent,
  FlightEventType,
  FlightStatus,
  GroundServiceSource,
} from "~/features/flight/model/flight.model";

const inFlightStatuses = [FlightStatus.TaxiingOut, FlightStatus.InCruise, FlightStatus.TaxiingIn];

const liveTrackableStatuses = [
  FlightStatus.CheckedIn,
  FlightStatus.BoardingStarted,
  FlightStatus.BoardingFinished,
  ...inFlightStatuses,
];

export function isInFlightStatus(status: FlightStatus): boolean {
  return inFlightStatuses.includes(status);
}

export function hasFlightEnded(status: FlightStatus): boolean {
  return status === FlightStatus.Closed || status === FlightStatus.Cancelled;
}

export function shouldPollForAdsbData(status: FlightStatus, hasLivePosition = false): boolean {
  return hasLivePosition && liveTrackableStatuses.includes(status);
}

export function isEmergencyEvent(type: FlightEventType): boolean {
  return (
    type === FlightEventType.EmergencyWasDeclared ||
    type === FlightEventType.EmergencyWasUpdated ||
    type === FlightEventType.EmergencyWasResolved
  );
}

export function isDiversionEvent(type: FlightEventType): boolean {
  return type === FlightEventType.DiversionWasReported || type === FlightEventType.DiversionWasUpdated;
}

export function leavesFlightUnchanged(type: FlightEventType): boolean {
  return type === FlightEventType.TurnaroundServiceWasChanged;
}

export function isFromSimbrief(event: FlightEvent): boolean {
  return event.payload?.source === "simbrief";
}

export function simbriefReleaseOf(event: FlightEvent): number | null {
  const release = event.payload?.release;

  return isFromSimbrief(event) && typeof release === "number" ? release : null;
}

export function groundServiceSourceOf(event: FlightEvent): GroundServiceSource | null {
  const source = event.payload?.source;

  return Object.values(GroundServiceSource).find((candidate) => candidate === source) ?? null;
}
