import React, { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import type { Diversion } from "~/features/diversion";
import type { FlightCancellation } from "~/features/flight/model/cancellation.model";
import {
  type Flight,
  type FlightEvent,
  type FlightPathElement,
  FlightStatus,
  type Loadsheets,
} from "~/features/flight/model/flight.model";
import { NO_LOADSHEETS } from "~/features/flight/model/loadsheets.model";
import { useApi } from "~/shared/api/useApi";

export type HistoryFlightContextType = {
  flight: Flight | null;
  loadsheets: Loadsheets;
  events: FlightEvent[];
  diversion: Diversion | null;
  cancellation: FlightCancellation | null;
  flightPath: FlightPathElement[];
  pathLoadFailed: boolean;
  loading: boolean;
  loadFailed: boolean;
};

export const HistoryFlightContext = createContext<HistoryFlightContextType | null>(null);

type Props = {
  flightId: string;
  initialFlight?: Flight | null;
  initialPath?: FlightPathElement[] | null;
  children: ReactNode;
};

export function HistoryFlightProvider({ flightId, initialFlight = null, initialPath = null, children }: Props) {
  const { flightService, diversionService } = useApi();
  const [seededPath] = useState(initialPath);
  const [flight, setFlight] = useState<Flight | null>(initialFlight);
  const [loadsheets, setLoadsheets] = useState<Loadsheets>(NO_LOADSHEETS);
  const [events, setEvents] = useState<FlightEvent[]>([]);
  const [diversion, setDiversion] = useState<Diversion | null>(null);
  const [cancellation, setCancellation] = useState<FlightCancellation | null>(null);
  const [flightPath, setFlightPath] = useState<FlightPathElement[]>(seededPath ?? []);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [pathLoadFailed, setPathLoadFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);
    setFlightPath(seededPath ?? []);
    setPathLoadFailed(false);
    flightService
      .fetchById(flightId)
      .then(async (f) => {
        if (cancelled) return;
        setFlight(f);
        const [e, d, c, l, p] = await Promise.all([
          flightService.fetchEventsByFlightId(flightId),
          f.isFlightDiverted ? diversionService.getByFlight(flightId) : Promise.resolve(null),
          f.status === FlightStatus.Cancelled
            ? flightService.fetchCancellation(flightId).catch(() => null)
            : Promise.resolve(null),
          flightService.fetchLoadsheets(flightId),
          seededPath !== null
            ? Promise.resolve(seededPath)
            : f.hasFlightPath
              ? flightService.fetchFlightPath(flightId).catch((error) => {
                  console.error("Failed to load the flight path", error);
                  if (!cancelled) setPathLoadFailed(true);
                  return [];
                })
              : Promise.resolve([]),
        ]);
        if (cancelled) return;
        setEvents(e);
        setDiversion(d);
        setCancellation(c);
        setLoadsheets(l);
        setFlightPath(p);
      })
      .catch((error) => {
        console.error("Failed to load flight history", error);
        if (!cancelled) setLoadFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [flightService, diversionService, flightId, seededPath]);

  return (
    <HistoryFlightContext.Provider
      value={{ flight, loadsheets, events, diversion, cancellation, flightPath, pathLoadFailed, loading, loadFailed }}
    >
      {children}
    </HistoryFlightContext.Provider>
  );
}

export function useHistoryFlight() {
  const ctx = useContext(HistoryFlightContext);
  if (!ctx) throw new Error("useHistoryFlight must be used within a HistoryFlightProvider");
  return ctx;
}
