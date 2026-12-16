import type {
  FlightPlanRevision,
  FlightPlanRevisions,
  PendingFlightPlanRevision,
  PlanTimes,
} from "~/features/flight/model/flightPlanRevision.model";
import type {
  ApiFlightPlanRevisionResponse,
  ApiFlightPlanRevisionsResponse,
  ApiPendingFlightPlanRevisionResponse,
  ApiPlanTimes,
} from "~/features/flight/request";

function parsePlanTimes(times: ApiPlanTimes): PlanTimes {
  return {
    offBlockTime: new Date(times.offBlockTime),
    takeoffTime: new Date(times.takeoffTime),
    arrivalTime: new Date(times.arrivalTime),
    onBlockTime: new Date(times.onBlockTime),
  };
}

function parseRevision(response: ApiFlightPlanRevisionResponse): FlightPlanRevision {
  return {
    ...response,
    generatedAt: response.generatedAt === null ? null : new Date(response.generatedAt),
    foundAt: new Date(response.foundAt),
    decidedAt: response.decidedAt === null ? null : new Date(response.decidedAt),
  };
}

function parsePending(response: ApiPendingFlightPlanRevisionResponse): PendingFlightPlanRevision {
  const { estimatedTimes } = response.changes;

  return {
    ...response,
    ...parseRevision(response),
    changes: {
      ...response.changes,
      estimatedTimes:
        estimatedTimes === null
          ? null
          : { before: parsePlanTimes(estimatedTimes.before), after: parsePlanTimes(estimatedTimes.after) },
    },
  };
}

export function parseFlightPlanRevisions(response: ApiFlightPlanRevisionsResponse): FlightPlanRevisions {
  return {
    pending: response.pending === null ? null : parsePending(response.pending),
    revisions: response.revisions.map(parseRevision),
  };
}
