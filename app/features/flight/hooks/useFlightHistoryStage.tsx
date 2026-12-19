import React, {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router";
import { useDataRefresh } from "~/app-state/useDataRefresh";
import { filterHistory, sameFlightIds } from "~/features/flight/model/calculation/flightHistory.calculation";
import { historyTracks } from "~/features/flight/model/calculation/historyOverview.calculation";
import type { Flight, FlightPathElement } from "~/features/flight/model/flight.model";
import { type HistoryFilter, type HistoryFlight, NO_HISTORY_FILTER } from "~/features/flight/model/flightHistory.model";
import type { HistoryTracks } from "~/features/flight/model/historyOverview.model";
import { toHistoryFlight } from "~/features/flight/model/mapper/flightHistory.mapper";
import { historyFlightPath } from "~/features/flight/model/mapper/historyView.mapper";
import type { MyPostcardCollection } from "~/features/postcard/model/postcard.model";
import { useApi } from "~/shared/api/useApi";
import type { GlobeInsets } from "~/shared/lib/globeCamera";
import type { GlobeCameraState, GlobeEntryCamera } from "~/shared/ui/Globe/GlobeMap";

const HANDOFF_TIMEOUT_MS = 5000;
const FULL_BLEED_QUERY = "(min-width: 768px)";
// Pointing at a flight this long loads it, so opening it rarely waits
const PREFETCH_DELAY_MS = 120;
// Opening a flight waits at most this long for it to load before the flight page shows its own loading state
const OPEN_WAIT_MS = 1200;

export type HistoryListStatus = "loading" | "ready" | "failed";

export type FlightHistoryHandoff = {
  flightId: string;
  camera: GlobeEntryCamera;
  startedAt: number;
};

type FlightHistoryList = {
  flights: HistoryFlight[];
  status: HistoryListStatus;
  retry: () => void;
  filter: HistoryFilter;
  setFilter: (filter: HistoryFilter) => void;
  shownFlights: HistoryFlight[];
  tracks: HistoryTracks;
  hoveredId: string | null;
  setHoveredId: (id: string | null) => void;
  selectedId: string | null;
  open: (flightId: string) => void;
  readListScroll: () => number;
  rememberListScroll: (top: number) => void;
  // The flights whose rows the list has in view, null until it has measured them
  rowsInView: ReadonlySet<string> | null;
  reportRowsInView: (flightIds: ReadonlySet<string>) => void;
};

type FlightHistoryStageView = {
  handoff: FlightHistoryHandoff | null;
  returnCamera: GlobeEntryCamera | null;
  rememberStageCamera: (camera: GlobeCameraState) => void;
  panelInset: number;
  setPanelInset: (inset: number) => void;
  flightInsets: GlobeInsets | null;
};

type FlightHistoryEntry = {
  handoff: FlightHistoryHandoff | null;
  completeHandoff: (flightId: string) => void;
  cachedFlight: (flightId: string) => Flight | null;
  cachedPath: (flightId: string) => FlightPathElement[] | null;
  rememberFlightCamera: (camera: GlobeCameraState) => void;
  reportFlightInsets: (insets: GlobeInsets) => void;
};

export type FlightHistoryStage = FlightHistoryList & FlightHistoryStageView & FlightHistoryEntry;

export const FlightHistoryStageContext = createContext<FlightHistoryStage | null>(null);

type Props = {
  flightId: string | undefined;
  children: ReactNode;
};

function firstLandingFlightIds(collection: MyPostcardCollection): ReadonlySet<string> {
  return new Set(
    collection.postcards.flatMap((postcard) => (postcard.firstLanding ? [postcard.firstLanding.flight.id] : [])),
  );
}

export function FlightHistoryStageProvider({ flightId, children }: Props) {
  const { flightService, myPostcardService } = useApi();
  const { markRefreshed } = useDataRefresh();
  const navigate = useNavigate();
  const [flights, setFlights] = useState<HistoryFlight[]>([]);
  const [status, setStatus] = useState<HistoryListStatus>("loading");
  const [filter, setFilter] = useState<HistoryFilter>(NO_HISTORY_FILTER);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [handoff, setHandoff] = useState<FlightHistoryHandoff | null>(null);
  const [returnCamera, setReturnCamera] = useState<GlobeEntryCamera | null>(null);
  const [shownFlightId, setShownFlightId] = useState(flightId);
  const [panelInset, setPanelInset] = useState(0);
  const [rowsInView, setRowsInView] = useState<ReadonlySet<string> | null>(null);
  const [flightInsets, setFlightInsets] = useState<GlobeInsets | null>(null);
  const isListVisited = useRef(flightId === undefined);
  const isLoading = useRef(false);
  const loadedFlights = useRef(new Map<string, Flight>());
  const loadedPaths = useRef(new Map<string, FlightPathElement[]>());
  const flightRequests = useRef(new Map<string, Promise<void>>());
  const openingId = useRef<string | null>(null);
  const listScroll = useRef(0);
  const stageCamera = useRef<GlobeCameraState | null>(null);
  const flightCamera = useRef<GlobeCameraState | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(() => {
    if (isLoading.current) return;
    isLoading.current = true;

    // The stamp for a first landing in a city is a nicety: without the postcards the list still loads
    const firstLandings = myPostcardService
      .fetchMine()
      .then(firstLandingFlightIds)
      .catch((error): ReadonlySet<string> => {
        console.error("Failed to load the postcards for the flight history", error);
        return new Set();
      });

    Promise.all([flightService.fetchMyHistory(), firstLandings])
      .then(([entries, firstLandingIds]) => {
        if (!alive.current) return;
        setFlights(entries.map((entry) => toHistoryFlight(entry, firstLandingIds)));
        setStatus("ready");
        markRefreshed();
      })
      .catch((error) => {
        console.error("Failed to load the flight history", error);
        if (alive.current) setStatus("failed");
      })
      .finally(() => {
        isLoading.current = false;
      });
  }, [flightService, myPostcardService, markRefreshed]);

  useEffect(() => {
    if (flightId === undefined) isListVisited.current = true;
    if (isListVisited.current && status === "loading") load();
  }, [load, flightId, status]);

  const tracks = useMemo(() => historyTracks(flights), [flights]);
  const shownFlights = useMemo(() => filterHistory(flights, filter), [flights, filter]);

  // The flight and the whole path flown, for the flight page to open on. A failed load is left for the page to
  // try again.
  const loadFlight = useCallback(
    (id: string): Promise<void> => {
      const pending = flightRequests.current.get(id);
      if (pending !== undefined) return pending;

      const request = flightService
        .fetchById(id)
        .then(async (flight) => {
          loadedFlights.current.set(id, flight);
          if (!flight.hasFlightPath) return;
          loadedPaths.current.set(id, await flightService.fetchFlightPath(id));
        })
        .catch((error) => {
          console.error("Failed to load the flight", error);
          flightRequests.current.delete(id);
        });
      flightRequests.current.set(id, request);
      return request;
    },
    [flightService],
  );

  useEffect(() => {
    if (hoveredId === null) return;

    const timer = window.setTimeout(() => loadFlight(hoveredId), PREFETCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [hoveredId, loadFlight]);

  useEffect(() => {
    if (handoff === null) return;

    const timer = window.setTimeout(() => setHandoff(null), HANDOFF_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [handoff]);

  useEffect(() => {
    if (flightId === shownFlightId) return;

    setShownFlightId(flightId);

    if (flightId === undefined) {
      openingId.current = null;
      setSelectedId(null);
      setHoveredId(null);
      setHandoff(null);
      if (shownFlightId !== undefined && flightCamera.current !== null) {
        setReturnCamera({ key: `return-${shownFlightId}-${Date.now()}`, read: () => flightCamera.current });
      }
    }
  }, [flightId, shownFlightId]);

  // The list slides away and the globe sets off at once; the flight page follows as soon as its flight has loaded,
  // usually already, from pointing at it, so it opens without a loading state
  const open = useCallback(
    (id: string) => {
      const fullBleed = window.matchMedia(FULL_BLEED_QUERY).matches;

      setSelectedId(id);
      flightCamera.current = null;
      setHandoff(
        fullBleed && stageCamera.current !== null
          ? {
              flightId: id,
              camera: { key: `handoff-${id}-${Date.now()}`, read: () => stageCamera.current },
              startedAt: performance.now(),
            }
          : null,
      );
      openingId.current = id;
      const waited = new Promise<void>((resolve) => window.setTimeout(resolve, OPEN_WAIT_MS));
      Promise.race([loadFlight(id), waited]).then(() => {
        if (alive.current && openingId.current === id) navigate(historyFlightPath(id));
      });
    },
    [navigate, loadFlight],
  );

  const completeHandoff = useCallback((id: string) => {
    setHandoff((current) => (current?.flightId === id ? null : current));
  }, []);

  const cachedFlight = useCallback((id: string) => loadedFlights.current.get(id) ?? null, []);
  const cachedPath = useCallback((id: string) => {
    const flight = loadedFlights.current.get(id);
    if (flight === undefined) return null;
    return loadedPaths.current.get(id) ?? (flight.hasFlightPath ? null : []);
  }, []);

  const rememberStageCamera = useCallback((camera: GlobeCameraState) => {
    stageCamera.current = camera;
  }, []);
  const rememberFlightCamera = useCallback((camera: GlobeCameraState) => {
    flightCamera.current = camera;
  }, []);
  const readListScroll = useCallback(() => listScroll.current, []);
  const rememberListScroll = useCallback((top: number) => {
    listScroll.current = top;
  }, []);
  const reportRowsInView = useCallback((flightIds: ReadonlySet<string>) => {
    setRowsInView((current) => (current !== null && sameFlightIds(current, flightIds) ? current : flightIds));
  }, []);
  const reportFlightInsets = useCallback((insets: GlobeInsets) => {
    setFlightInsets((current) =>
      current !== null && current.top === insets.top && current.bottom === insets.bottom ? current : insets,
    );
  }, []);

  const retry = useCallback(() => {
    setStatus("loading");
    load();
  }, [load]);

  const value = useMemo(
    (): FlightHistoryStage => ({
      flights,
      status,
      retry,
      filter,
      setFilter,
      shownFlights,
      tracks,
      hoveredId,
      setHoveredId,
      selectedId,
      open,
      readListScroll,
      rememberListScroll,
      rowsInView,
      reportRowsInView,
      handoff,
      returnCamera,
      rememberStageCamera,
      panelInset,
      setPanelInset,
      flightInsets,
      completeHandoff,
      cachedFlight,
      cachedPath,
      rememberFlightCamera,
      reportFlightInsets,
    }),
    [
      flights,
      status,
      retry,
      filter,
      shownFlights,
      tracks,
      hoveredId,
      selectedId,
      open,
      readListScroll,
      rememberListScroll,
      rowsInView,
      reportRowsInView,
      handoff,
      returnCamera,
      rememberStageCamera,
      panelInset,
      flightInsets,
      completeHandoff,
      cachedFlight,
      cachedPath,
      rememberFlightCamera,
      reportFlightInsets,
    ],
  );

  return <FlightHistoryStageContext.Provider value={value}>{children}</FlightHistoryStageContext.Provider>;
}

export function useFlightHistoryStage(): FlightHistoryStage {
  const context = useContext(FlightHistoryStageContext);
  if (!context) throw new Error("useFlightHistoryStage must be used within a FlightHistoryStageProvider");
  return context;
}

export function useFlightHistoryEntry(): FlightHistoryEntry | null {
  return useContext(FlightHistoryStageContext);
}
