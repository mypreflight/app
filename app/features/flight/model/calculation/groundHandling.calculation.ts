import {
  FlightServiceType,
  FlightStatus,
  type GroundHandling,
  type GroundHandlingCount,
  GroundHandlingService,
  GroundHandlingState,
  type GroundHandlings,
} from "~/features/flight/model/flight.model";
import {
  GROUND_HANDLING_STALE_AFTER_MS,
  type GroundHandlingProgress,
  type PerformingProgress,
} from "~/features/flight/model/groundHandling.model";

export function showsPassengers(serviceType: FlightServiceType): boolean {
  return serviceType === FlightServiceType.Passenger;
}

function isFull(count: GroundHandlingCount): boolean {
  return count.done >= count.total;
}

function shownCounts(handling: GroundHandling, serviceType: FlightServiceType): GroundHandlingCount[] {
  const passengers = showsPassengers(serviceType) && handling.passengers !== null ? [handling.passengers] : [];

  return [...passengers, ...handling.holds];
}

export function isGroundHandlingFresh(handling: GroundHandling, now: Date): boolean {
  return now.getTime() - handling.lastSeenAt.getTime() <= GROUND_HANDLING_STALE_AFTER_MS;
}

export function groundHandlingProgress(
  handling: GroundHandling,
  serviceType: FlightServiceType,
  now: Date,
): GroundHandlingProgress {
  switch (handling.state) {
    case GroundHandlingState.Completed:
      return { kind: "completed", at: handling.completedAt ?? handling.lastSeenAt };
    case GroundHandlingState.Bypassed:
      return { kind: "bypassed", lastSeenAt: handling.lastSeenAt };
  }

  if (!isGroundHandlingFresh(handling, now)) {
    return { kind: "stale", lastSeenAt: handling.lastSeenAt };
  }

  if (handling.state === GroundHandlingState.Requested) {
    return { kind: "requested" };
  }

  return performingProgress(handling, serviceType);
}

export function performingProgress(handling: GroundHandling, serviceType: FlightServiceType): PerformingProgress {
  if (handling.estimatedCompletionAt !== null) {
    return { kind: "estimate", at: handling.estimatedCompletionAt };
  }

  const counts = shownCounts(handling, serviceType);

  return counts.length > 0 && counts.every(isFull) ? { kind: "finishingUp" } : { kind: "estimating" };
}

export function percentOf(count: GroundHandlingCount): number {
  return count.total <= 0 ? 0 : Math.min(100, Math.round((count.done / count.total) * 100));
}

const BOARDING_STATUSES: FlightStatus[] = [
  FlightStatus.CheckedIn,
  FlightStatus.BoardingStarted,
  FlightStatus.BoardingFinished,
];

const DEBOARDING_STATUSES: FlightStatus[] = [FlightStatus.OnBlock, FlightStatus.OffboardingStarted];

export function serviceDuring(status: FlightStatus): GroundHandlingService | null {
  if (BOARDING_STATUSES.includes(status)) {
    return GroundHandlingService.Boarding;
  }

  return DEBOARDING_STATUSES.includes(status) ? GroundHandlingService.Deboarding : null;
}

export function runningGroundHandling(
  handlings: GroundHandlings,
  status: FlightStatus,
  now: Date,
): GroundHandling | null {
  const service = serviceDuring(status);
  const handling = service === null ? undefined : handlings[service];

  if (handling === undefined || handling.state !== GroundHandlingState.Performing) {
    return null;
  }

  return isGroundHandlingFresh(handling, now) ? handling : null;
}
