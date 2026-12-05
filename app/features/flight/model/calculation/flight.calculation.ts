import {
  type CrewMember,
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

export function shouldPollForAdsbData(status: FlightStatus, hasLivePosition = false): boolean {
  return hasLivePosition && liveTrackableStatuses.includes(status);
}

const FLIGHT_DECK_ROLES = new Set(["cpt", "capt", "fo", "so", "fe", "rp"]);

export function isPurser(member: CrewMember): boolean {
  return member.role === "pu";
}

export function isFlightDeckCrew(member: CrewMember): boolean {
  return FLIGHT_DECK_ROLES.has(member.role);
}

export function isCaptain(member: CrewMember): boolean {
  return member.role === "cpt" || member.role === "capt";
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

export function groundServiceSourceOf(event: FlightEvent): GroundServiceSource | null {
  const source = event.payload?.source;

  return Object.values(GroundServiceSource).find((candidate) => candidate === source) ?? null;
}
