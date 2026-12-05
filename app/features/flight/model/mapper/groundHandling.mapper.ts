import {
  FlightServiceType,
  type GroundHandling,
  type GroundHandlingHold,
  GroundHandlingService,
} from "~/features/flight/model/flight.model";
import type { ApiGroundHandlingCountResponse, ApiGroundHandlingResponse } from "~/features/flight/request";
import { toDateOrNull } from "~/shared/lib/date";
import { capitalise } from "~/shared/lib/text";

function parseCount<Count extends ApiGroundHandlingCountResponse>(
  count: Count,
): Omit<Count, "estimatedDoneAt"> & { estimatedDoneAt: Date | null } {
  return { ...count, estimatedDoneAt: toDateOrNull(count.estimatedDoneAt) };
}

export function parseGroundHandling(response: ApiGroundHandlingResponse): GroundHandling {
  return {
    ...response,
    startedAt: new Date(response.startedAt),
    lastSeenAt: new Date(response.lastSeenAt),
    completedAt: toDateOrNull(response.completedAt),
    passengers: response.passengers === null ? null : parseCount(response.passengers),
    holds: response.holds.map(parseCount),
    estimatedCompletionAt: toDateOrNull(response.estimatedCompletionAt),
  };
}

export function groundHandlingTitle(service: GroundHandlingService, serviceType: FlightServiceType): string {
  const cargo = serviceType === FlightServiceType.Cargo;

  if (service === GroundHandlingService.Boarding) {
    return cargo ? "Loading cargo" : "Boarding";
  }

  return cargo ? "Unloading cargo" : "Deboarding";
}

export function holdLabel(hold: GroundHandlingHold): string {
  return `${capitalise(hold.hold)} hold`;
}
