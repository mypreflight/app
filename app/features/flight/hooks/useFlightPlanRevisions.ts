import { useCallback, useEffect, useState } from "react";
import { type FlightEvent, FlightEventType } from "~/features/flight/model/flight.model";
import { type FlightPlanRevisions, NO_FLIGHT_PLAN_REVISIONS } from "~/features/flight/model/flightPlanRevision.model";
import { useApi } from "~/shared/api/useApi";

const REVISION_EVENTS = new Set<FlightEventType>([
  FlightEventType.FlightPlanRevisionWasFound,
  FlightEventType.FlightPlanRevisionWasAccepted,
  FlightEventType.FlightPlanRevisionWasRejected,
  FlightEventType.BoardingWasFinished,
  FlightEventType.OffBlockWasReported,
  FlightEventType.FlightWasCancelled,
  FlightEventType.FlightWasClosed,
]);

function latestRevisionEventId(events: FlightEvent[]): string | null {
  return events.find((event) => REVISION_EVENTS.has(event.type))?.id ?? null;
}

type LoadedRevisions = {
  flightId: string;
  version: string;
  revisions: FlightPlanRevisions;
};

type FlightPlanRevisionsState = {
  revisions: FlightPlanRevisions;
  accept: (revisionId: string) => Promise<void>;
  reject: (revisionId: string) => Promise<void>;
};

export function useFlightPlanRevisions(
  flightId: string,
  enabled: boolean,
  events: FlightEvent[],
): FlightPlanRevisionsState {
  const { flightService } = useApi();
  const [loaded, setLoaded] = useState<LoadedRevisions | null>(null);
  const [loads, setLoads] = useState(0);
  const version = `${latestRevisionEventId(events) ?? "none"}:${loads}`;

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let stale = false;
    flightService.fetchFlightPlanRevisions(flightId).then(
      (revisions) => {
        if (!stale) {
          setLoaded({ flightId, version, revisions });
        }
      },
      (err: unknown) => console.error("Cannot fetch the flight plan revisions", err),
    );

    return () => {
      stale = true;
    };
  }, [flightService, flightId, enabled, version]);

  const revisions = loaded !== null && loaded.flightId === flightId ? loaded.revisions : NO_FLIGHT_PLAN_REVISIONS;

  const accept = useCallback(
    async (revisionId: string) => {
      await flightService.acceptFlightPlanRevision(flightId, revisionId);
      setLoads((count) => count + 1);
    },
    [flightService, flightId],
  );

  const reject = useCallback(
    async (revisionId: string) => {
      await flightService.rejectFlightPlanRevision(flightId, revisionId);
      setLoads((count) => count + 1);
    },
    [flightService, flightId],
  );

  return { revisions, accept, reject };
}
