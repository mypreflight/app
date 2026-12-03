import {
  FlightServiceType,
  FlightStatus,
  type GroundHandling,
  type GroundHandlingCount,
  type GroundHandlingHold,
  GroundHandlingService,
  GroundHandlingState,
  type GroundHandlings,
} from "~/features/flight/model";
import type { ApiGroundHandlingCountResponse, ApiGroundHandlingResponse } from "~/features/flight/request";

export const GROUND_HANDLING_STALE_AFTER_MS = 60_000;

export type GroundHandlingProgress =
  | { kind: "requested" }
  | { kind: "estimate"; at: Date }
  | { kind: "estimating" }
  | { kind: "finishingUp" }
  | { kind: "stale"; lastSeenAt: Date }
  | { kind: "completed"; at: Date }
  | { kind: "bypassed"; lastSeenAt: Date };

function parseDate(value: string | null): Date | null {
  return value === null ? null : new Date(value);
}

function parseCount(count: ApiGroundHandlingCountResponse): GroundHandlingCount {
  return { done: count.done, total: count.total, estimatedDoneAt: parseDate(count.estimatedDoneAt) };
}

export function parseGroundHandling(response: ApiGroundHandlingResponse): GroundHandling {
  return {
    flightId: response.flightId,
    service: response.service,
    state: response.state,
    startedAt: new Date(response.startedAt),
    lastSeenAt: new Date(response.lastSeenAt),
    completedAt: parseDate(response.completedAt),
    passengers: response.passengers === null ? null : parseCount(response.passengers),
    bagsPercent: response.bagsPercent,
    holds: response.holds.map((hold) => ({
      ...parseCount(hold),
      hold: hold.hold,
      unit: hold.unit,
      trip: hold.trip,
      trips: hold.trips,
    })),
    estimatedCompletionAt: parseDate(response.estimatedCompletionAt),
  };
}

export function mergeGroundHandling(
  current: GroundHandlings,
  incoming: GroundHandling,
  flightId: string | null,
): GroundHandlings {
  if (incoming.flightId !== flightId) {
    return current;
  }

  const held = current[incoming.service];

  if (held !== undefined && held.lastSeenAt.getTime() > incoming.lastSeenAt.getTime()) {
    return current;
  }

  return { ...current, [incoming.service]: incoming };
}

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

  if (handling.estimatedCompletionAt !== null) {
    return { kind: "estimate", at: handling.estimatedCompletionAt };
  }

  const counts = shownCounts(handling, serviceType);

  return counts.length > 0 && counts.every(isFull) ? { kind: "finishingUp" } : { kind: "estimating" };
}

export function groundHandlingTitle(service: GroundHandlingService, serviceType: FlightServiceType): string {
  const cargo = serviceType === FlightServiceType.Cargo;

  if (service === GroundHandlingService.Boarding) {
    return cargo ? "Loading cargo" : "Boarding";
  }

  return cargo ? "Unloading cargo" : "Deboarding";
}

export function holdLabel(hold: GroundHandlingHold): string {
  const name = hold.hold.trim();

  return name === "" ? "Hold" : `${name.charAt(0).toUpperCase()}${name.slice(1)} hold`;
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
