import { FlightStatus } from "~/features/flight/model/flight.model";
import type { Rotation, RotationLeg } from "~/features/rotation/model/rotation.model";

const MIN_LEGS_TO_MARK_READY = 2;

function hasContinuousChain(rotation: Rotation): boolean {
  const ordered = rotation.orderedLegs;

  return ordered.every((leg, index) => {
    const legValid = leg.departure.id !== leg.arrival.id && leg.offBlockTime.getTime() < leg.onBlockTime.getTime();
    if (index === 0) {
      return legValid;
    }
    const previous = ordered[index - 1];
    const chained = leg.departure.id === previous.arrival.id;
    const noOverlap = leg.offBlockTime.getTime() >= previous.onBlockTime.getTime();
    return legValid && chained && noOverlap;
  });
}

export function canChangeLegSet(rotation: Rotation): boolean {
  return rotation.isDraft;
}

export function canEditRotation(rotation: Rotation): boolean {
  return rotation.isDraft;
}

export function canMarkRotationReady(rotation: Rotation): boolean {
  return rotation.isDraft && rotation.legs.length >= MIN_LEGS_TO_MARK_READY && hasContinuousChain(rotation);
}

export function canRemoveRotation(rotation: Rotation): boolean {
  return rotation.isDraft;
}

export function canChangeLegFlight(rotation: Rotation): boolean {
  return rotation.isActive;
}

export function canAttachFlight(flightStatus: FlightStatus): boolean {
  return flightStatus === FlightStatus.Created;
}

export function canDetachFlight(leg: RotationLeg): boolean {
  return leg.flight?.status === FlightStatus.Created;
}
