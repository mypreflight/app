import { useEffect, useState } from "react";
import type { FlightEvent, FlightStatus } from "~/features/flight/model/flight.model";
import { useApi } from "~/shared/api/useApi";

const NO_EVENTS: FlightEvent[] = [];

type LoadedEvents = {
  flightId: string;
  status: FlightStatus;
  events: FlightEvent[];
};

export function useFlightEvents(flightId: string, status: FlightStatus): FlightEvent[] {
  const { flightService } = useApi();
  const [loaded, setLoaded] = useState<LoadedEvents | null>(null);

  useEffect(() => {
    let cancelled = false;
    flightService
      .fetchEventsByFlightId(flightId)
      .then((events) => !cancelled && setLoaded({ flightId, status, events }))
      .catch((err) => console.error("Cannot fetch the flight's events", err));

    return () => {
      cancelled = true;
    };
  }, [flightService, flightId, status]);

  return loaded?.flightId === flightId ? loaded.events : NO_EVENTS;
}
