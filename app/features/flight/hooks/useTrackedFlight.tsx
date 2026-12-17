import React, {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from "react";
import { useAuth } from "~/app-state/useAuth";
import { useDataRefresh } from "~/app-state/useDataRefresh";
import type { DelayRequest } from "~/features/delay";
import type { RejectDelayReportRequest, ReportDelayRequest } from "~/features/delay/request";
import type { Diversion } from "~/features/diversion";
import type { ReportDiversionRequest, UpdateDiversionRequest } from "~/features/diversion/request";
import type { Emergency } from "~/features/emergency";
import type { DeclareEmergencyRequest, UpdateEmergencyRequest } from "~/features/emergency/request";
import { type FlightConnectionStatus, subscribeToFlightEvents } from "~/features/flight/events.socket";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import { useLocalGroundFeed } from "~/features/flight/hooks/useLocalGroundFeed";
import { isEmergencyEvent, leavesFlightUnchanged } from "~/features/flight/model/calculation/flight.calculation";
import {
  isGroundHandlingRunning,
  withLocalGroundFeed,
} from "~/features/flight/model/calculation/localGroundFeed.calculation";
import type {
  FilledSchedule,
  Flight,
  FlightEvent,
  GroundHandling,
  GroundHandlings,
  Loadsheet,
  Loadsheets,
} from "~/features/flight/model/flight.model";
import { NO_GROUND_HANDLING } from "~/features/flight/model/groundHandling.model";
import { NO_LOADSHEETS } from "~/features/flight/model/loadsheets.model";
import { canReadLocalGroundFeed } from "~/features/flight/model/policy/localGroundFeed.policy";
import { TRANSPONDER_CLOCK_TICK_MS, type TransponderStatus } from "~/features/flight/model/transponderStatus.model";
import type { CancelFlightRequest } from "~/features/flight/request";
import type { GsxSettingsResponse } from "~/features/user/request";
import { useApi } from "~/shared/api/useApi";
import { useNow } from "~/shared/hooks/useNow";
import { useModalSkyTimezone } from "~/shared/lib/modalSky";

function sortNewestFirst(events: FlightEvent[]): FlightEvent[] {
  return [...events].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

type State = {
  flightId: string | null;
  events: FlightEvent[];
  flight: Flight | null;
  loadsheets: Loadsheets;
  emergencies: Emergency[];
  emergenciesLoadFailed: boolean;
  diversion: Diversion | null;
  delayRequest: DelayRequest | null;
  gsxSettings: GsxSettingsResponse | null;
  groundHandling: GroundHandlings;
  transponderStatus: TransponderStatus | null;
  loading: boolean;
  connectionStatus: FlightConnectionStatus;
};

const initialState: State = {
  flightId: null,
  flight: null,
  loadsheets: NO_LOADSHEETS,
  events: [],
  emergencies: [],
  emergenciesLoadFailed: false,
  diversion: null,
  delayRequest: null,
  gsxSettings: null,
  groundHandling: NO_GROUND_HANDLING,
  transponderStatus: null,
  loading: false,
  connectionStatus: "connecting",
};

type Action =
  | { type: "SET_TRACKED_FLIGHT"; payload: Flight }
  | { type: "SET_TRACKED_FLIGHT_LOADSHEETS"; payload: Loadsheets }
  | { type: "SET_TRACKED_FLIGHT_EVENTS"; payload: FlightEvent[] }
  | { type: "PREPEND_TRACKED_FLIGHT_EVENT"; payload: FlightEvent }
  | { type: "SET_TRACKED_FLIGHT_EMERGENCIES"; payload: Emergency[] }
  | { type: "SET_TRACKED_FLIGHT_EMERGENCIES_LOAD_FAILED" }
  | { type: "SET_TRACKED_FLIGHT_DIVERSION"; payload: Diversion | null }
  | { type: "SET_TRACKED_FLIGHT_DELAY"; payload: DelayRequest | null }
  | { type: "SET_GSX_SETTINGS"; payload: GsxSettingsResponse | null }
  | { type: "MERGE_GROUND_HANDLING"; payload: GroundHandling }
  | { type: "SET_TRANSPONDER_STATUS"; payload: TransponderStatus }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_CONNECTION_STATUS"; payload: FlightConnectionStatus }
  | { type: "SET_FLIGHT_ID"; payload: string | null };

const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case "SET_TRACKED_FLIGHT":
      return { ...state, flight: action.payload };
    case "SET_TRACKED_FLIGHT_LOADSHEETS":
      return { ...state, loadsheets: action.payload };
    case "SET_TRACKED_FLIGHT_EVENTS":
      return { ...state, events: action.payload };
    case "PREPEND_TRACKED_FLIGHT_EVENT":
      if (action.payload.id && state.events.some((event) => event.id === action.payload.id)) return state;
      return { ...state, events: [action.payload, ...state.events] };
    case "SET_TRACKED_FLIGHT_EMERGENCIES":
      return { ...state, emergencies: action.payload, emergenciesLoadFailed: false };
    case "SET_TRACKED_FLIGHT_EMERGENCIES_LOAD_FAILED":
      return { ...state, emergenciesLoadFailed: true };
    case "SET_TRACKED_FLIGHT_DIVERSION":
      return { ...state, diversion: action.payload };
    case "SET_TRACKED_FLIGHT_DELAY":
      return { ...state, delayRequest: action.payload };
    case "SET_GSX_SETTINGS":
      return { ...state, gsxSettings: action.payload };
    case "MERGE_GROUND_HANDLING":
      return action.payload.flightId === state.flightId
        ? { ...state, groundHandling: { ...state.groundHandling, [action.payload.service]: action.payload } }
        : state;
    case "SET_TRANSPONDER_STATUS":
      return action.payload.flightId === state.flightId ? { ...state, transponderStatus: action.payload } : state;
    case "SET_LOADING":
      return { ...state, loading: action.payload };
    case "SET_CONNECTION_STATUS":
      return { ...state, connectionStatus: action.payload };
    case "SET_FLIGHT_ID":
      return action.payload === state.flightId
        ? state
        : { ...state, flightId: action.payload, groundHandling: NO_GROUND_HANDLING, transponderStatus: null };
    default:
      return state;
  }
};

export type TrackedFlightContextType = {
  flight: Flight | null;
  loadsheets: Loadsheets;
  events: FlightEvent[];
  emergencies: Emergency[];
  emergenciesLoadFailed: boolean;
  activeEmergency: Emergency | null;
  diversion: Diversion | null;
  delayRequest: DelayRequest | null;
  gsxSettings: GsxSettingsResponse | null;
  groundHandling: GroundHandlings;
  transponderStatus: TransponderStatus | null;
  loading: boolean;
  connectionStatus: FlightConnectionStatus;
  setFlightId: (flightId: string) => void;
  reconnect: () => void;
  reload: () => Promise<void>;
  checkIn: (schedule: FilledSchedule) => Promise<void>;
  reportPredictedTimes: (times: Partial<FilledSchedule>) => Promise<void>;
  startBoarding: () => Promise<void>;
  finishBoarding: (loadsheet: Loadsheet | null) => Promise<void>;
  reportOffBlock: () => Promise<void>;
  reportTakeoff: () => Promise<void>;
  reportArrival: () => Promise<void>;
  reportOnBlock: () => Promise<void>;
  startOffboarding: () => Promise<void>;
  finishOffboarding: () => Promise<void>;
  close: (actualFuelBurned: number) => Promise<void>;
  cancel: (body: CancelFlightRequest) => Promise<void>;
  declareEmergency: (body: DeclareEmergencyRequest) => Promise<void>;
  updateEmergency: (emergencyId: string, body: UpdateEmergencyRequest) => Promise<void>;
  resolveEmergency: (emergencyId: string) => Promise<void>;
  reportDiversion: (body: ReportDiversionRequest) => Promise<void>;
  updateDiversion: (body: UpdateDiversionRequest) => Promise<void>;
  fileDelayReport: (body: ReportDelayRequest) => Promise<void>;
  removeDelayReport: (reportId: string) => Promise<void>;
  acceptDelayReport: (reportId: string) => Promise<void>;
  rejectDelayReport: (reportId: string, body: RejectDelayReportRequest) => Promise<void>;
};

export const TrackedFlightContext = createContext<TrackedFlightContextType>({
  flight: null,
  loadsheets: NO_LOADSHEETS,
  events: [],
  emergencies: [],
  emergenciesLoadFailed: false,
  activeEmergency: null,
  diversion: null,
  delayRequest: null,
  gsxSettings: null,
  groundHandling: NO_GROUND_HANDLING,
  transponderStatus: null,
  loading: false,
  connectionStatus: "connecting",
  setFlightId: () => {},
  reconnect: () => {},
  reload: async () => {},
  checkIn: async () => {},
  reportPredictedTimes: async () => {},
  startBoarding: async () => {},
  finishBoarding: async () => {},
  reportOffBlock: async () => {},
  reportTakeoff: async () => {},
  reportArrival: async () => {},
  reportOnBlock: async () => {},
  startOffboarding: async () => {},
  finishOffboarding: async () => {},
  close: async () => {},
  cancel: async () => {},
  declareEmergency: async () => {},
  updateEmergency: async () => {},
  resolveEmergency: async () => {},
  reportDiversion: async () => {},
  updateDiversion: async () => {},
  fileDelayReport: async () => {},
  removeDelayReport: async () => {},
  acceptDelayReport: async () => {},
  rejectDelayReport: async () => {},
});

type FlightStateProviderProps = {
  children: ReactNode;
  readsGsxSettings?: boolean;
  initialFlight?: Flight | null;
};

function seededState(flight: Flight | null): State {
  return flight === null ? initialState : { ...initialState, flightId: flight.id, flight, loading: true };
}

export const TrackedFlightProvider = ({
  children,
  readsGsxSettings = false,
  initialFlight = null,
}: FlightStateProviderProps) => {
  const [state, dispatch] = useReducer(reducer, initialFlight, seededState);
  const { flightService, emergencyService, diversionService, delayService, userService } = useApi();
  const { markRefreshed } = useDataRefresh();
  const { refresh: refreshCurrentFlight } = useCurrentFlight();
  const teardownSubscription = useRef<(() => void) | null>(null);
  const initialLoadDone = useRef(false);

  const setFlightId = useCallback((flightId: string) => {
    dispatch({ type: "SET_FLIGHT_ID", payload: flightId });
  }, []);

  const loadFlight = useCallback(
    async (silent = false) => {
      if (!state.flightId) return;
      if (!silent) dispatch({ type: "SET_LOADING", payload: true });
      const updatedFlight = await flightService.fetchById(state.flightId);
      const diversion = updatedFlight.isFlightDiverted ? await diversionService.getByFlight(state.flightId) : null;
      const [loadsheets, delayRequest, gsxSettings] = await Promise.all([
        flightService.fetchLoadsheets(state.flightId),
        delayService.getByFlight(state.flightId),
        readsGsxSettings ? userService.fetchGsxSettings().catch(() => null) : null,
      ]);
      dispatch({ type: "SET_TRACKED_FLIGHT", payload: updatedFlight });
      dispatch({ type: "SET_TRACKED_FLIGHT_LOADSHEETS", payload: loadsheets });
      dispatch({ type: "SET_TRACKED_FLIGHT_DIVERSION", payload: diversion });
      dispatch({ type: "SET_TRACKED_FLIGHT_DELAY", payload: delayRequest });
      dispatch({ type: "SET_GSX_SETTINGS", payload: gsxSettings });
      markRefreshed();
      if (!silent) {
        if (initialLoadDone.current) refreshCurrentFlight();
        initialLoadDone.current = true;
        dispatch({ type: "SET_LOADING", payload: false });
      }
    },
    [
      flightService,
      diversionService,
      delayService,
      userService,
      readsGsxSettings,
      state.flightId,
      markRefreshed,
      refreshCurrentFlight,
    ],
  );

  const openSubscription = useCallback(() => {
    if (!state.flightId) return;
    teardownSubscription.current?.();
    teardownSubscription.current = subscribeToFlightEvents(state.flightId, {
      onHistory: (events) => {
        dispatch({ type: "SET_TRACKED_FLIGHT_EVENTS", payload: sortNewestFirst(events) });
        markRefreshed();
      },
      onEvent: (event) => {
        dispatch({ type: "PREPEND_TRACKED_FLIGHT_EVENT", payload: event });
        markRefreshed();
        if (!leavesFlightUnchanged(event.type)) {
          loadFlight(true);
        }
      },
      onGroundHandling: (handling) => dispatch({ type: "MERGE_GROUND_HANDLING", payload: handling }),
      onTransponderStatus: (status) => dispatch({ type: "SET_TRANSPONDER_STATUS", payload: status }),
      onStatus: (status) => dispatch({ type: "SET_CONNECTION_STATUS", payload: status }),
      onError: (error) => console.error("Flight events subscription failed", error),
    });
  }, [state.flightId, markRefreshed, loadFlight]);

  const reconnect = useCallback(() => {
    loadFlight(true);
    openSubscription();
  }, [loadFlight, openSubscription]);

  useEffect(() => {
    if (!state.flightId) return;
    loadFlight();
    openSubscription();
    return () => {
      teardownSubscription.current?.();
      teardownSubscription.current = null;
    };
  }, [state.flightId, loadFlight, openSubscription]);

  const { user } = useAuth();
  const now = useNow(TRANSPONDER_CLOCK_TICK_MS);
  const captainId = state.flight?.pilot?.id ?? null;
  const viewerIsCaptain = user !== null && captainId !== null && user.id === captainId;
  const readsLocalFeed = canReadLocalGroundFeed(
    viewerIsCaptain,
    state.transponderStatus,
    state.flightId,
    isGroundHandlingRunning(state.groundHandling),
    now,
  );
  const localFeed = useLocalGroundFeed(readsLocalFeed ? (state.transponderStatus?.localFeedPort ?? null) : null);
  const groundHandling = useMemo(
    () => withLocalGroundFeed(state.groundHandling, localFeed, state.flightId),
    [state.groundHandling, localFeed, state.flightId],
  );

  const emergencyEventIds = state.events
    .filter((event) => isEmergencyEvent(event.type))
    .map((event) => event.id)
    .join(",");
  const hasActiveEmergency = state.flight?.hasActiveEmergency ?? false;

  useEffect(() => {
    if (!state.flightId) return;
    if (!hasActiveEmergency && emergencyEventIds.length === 0) {
      dispatch({ type: "SET_TRACKED_FLIGHT_EMERGENCIES", payload: [] });
      return;
    }
    emergencyService
      .listByFlight(state.flightId)
      .then((emergencies) => dispatch({ type: "SET_TRACKED_FLIGHT_EMERGENCIES", payload: emergencies }))
      .catch((error) => {
        console.error("Failed to load flight emergencies", error);
        dispatch({ type: "SET_TRACKED_FLIGHT_EMERGENCIES_LOAD_FAILED" });
      });
  }, [state.flightId, hasActiveEmergency, emergencyEventIds, emergencyService]);

  const checkIn = useCallback(
    async (schedule: FilledSchedule) => {
      if (!state.flightId) return;
      await flightService.checkIn(state.flightId, schedule);
      await loadFlight();
    },
    [flightService, state.flightId, loadFlight],
  );

  const reportPredictedTimes = useCallback(
    async (times: Partial<FilledSchedule>) => {
      if (!state.flightId) return;
      await flightService.updatePredictedTimesheet(state.flightId, times);
      await loadFlight();
    },
    [flightService, state.flightId, loadFlight],
  );

  const startBoarding = useCallback(async () => {
    if (!state.flightId) return;
    await flightService.startBoarding(state.flightId);
    await loadFlight();
  }, [flightService, state.flightId, loadFlight]);

  const finishBoarding = useCallback(
    async (loadsheet: Loadsheet | null) => {
      if (!state.flightId) return;
      await flightService.finishBoarding(state.flightId, loadsheet);
      await loadFlight();
    },
    [flightService, state.flightId, loadFlight],
  );

  const reportOffBlock = useCallback(async () => {
    if (!state.flightId) return;
    await flightService.reportOffBlock(state.flightId);
    await loadFlight();
  }, [flightService, state.flightId, loadFlight]);

  const reportTakeoff = useCallback(async () => {
    if (!state.flightId) return;
    await flightService.reportTakeoff(state.flightId);
    await loadFlight();
  }, [flightService, state.flightId, loadFlight]);

  const reportArrival = useCallback(async () => {
    if (!state.flightId) return;
    await flightService.reportArrival(state.flightId);
    await loadFlight();
  }, [flightService, state.flightId, loadFlight]);

  const reportOnBlock = useCallback(async () => {
    if (!state.flightId) return;
    await flightService.reportOnBlock(state.flightId);
    await loadFlight();
  }, [flightService, state.flightId, loadFlight]);

  const startOffboarding = useCallback(async () => {
    if (!state.flightId) return;
    await flightService.startOffboarding(state.flightId);
    await loadFlight();
  }, [flightService, state.flightId, loadFlight]);

  const finishOffboarding = useCallback(async () => {
    if (!state.flightId) return;
    await flightService.finishOffboarding(state.flightId);
    await loadFlight();
  }, [flightService, state.flightId, loadFlight]);

  const close = useCallback(
    async (actualFuelBurned: number) => {
      if (!state.flightId) return;
      await flightService.close(state.flightId, actualFuelBurned);
      await loadFlight();
    },
    [flightService, state.flightId, loadFlight],
  );

  const cancel = useCallback(
    async (body: CancelFlightRequest) => {
      if (!state.flightId) return;
      await flightService.cancel(state.flightId, body);
      await loadFlight();
    },
    [flightService, state.flightId, loadFlight],
  );

  const declareEmergency = useCallback(
    async (body: DeclareEmergencyRequest) => {
      if (!state.flightId) return;
      await emergencyService.declare(state.flightId, body);
      await loadFlight(true);
    },
    [emergencyService, state.flightId, loadFlight],
  );

  const updateEmergency = useCallback(
    async (emergencyId: string, body: UpdateEmergencyRequest) => {
      if (!state.flightId) return;
      await emergencyService.update(state.flightId, emergencyId, body);
      await loadFlight(true);
    },
    [emergencyService, state.flightId, loadFlight],
  );

  const resolveEmergency = useCallback(
    async (emergencyId: string) => {
      if (!state.flightId) return;
      await emergencyService.resolve(state.flightId, emergencyId);
      await loadFlight(true);
    },
    [emergencyService, state.flightId, loadFlight],
  );

  const reportDiversion = useCallback(
    async (body: ReportDiversionRequest) => {
      if (!state.flightId) return;
      await diversionService.report(state.flightId, body);
      await loadFlight(true);
    },
    [diversionService, state.flightId, loadFlight],
  );

  const updateDiversion = useCallback(
    async (body: UpdateDiversionRequest) => {
      if (!state.flightId) return;
      await diversionService.update(state.flightId, body);
      await loadFlight(true);
    },
    [diversionService, state.flightId, loadFlight],
  );

  const fileDelayReport = useCallback(
    async (body: ReportDelayRequest) => {
      if (!state.flightId) return;
      await delayService.fileReport(state.flightId, body);
      await loadFlight(true);
    },
    [delayService, state.flightId, loadFlight],
  );

  const removeDelayReport = useCallback(
    async (reportId: string) => {
      if (!state.flightId) return;
      await delayService.removeReport(state.flightId, reportId);
      await loadFlight(true);
    },
    [delayService, state.flightId, loadFlight],
  );

  const acceptDelayReport = useCallback(
    async (reportId: string) => {
      if (!state.flightId) return;
      await delayService.acceptReport(state.flightId, reportId);
      await loadFlight(true);
    },
    [delayService, state.flightId, loadFlight],
  );

  const rejectDelayReport = useCallback(
    async (reportId: string, body: RejectDelayReportRequest) => {
      if (!state.flightId) return;
      await delayService.rejectReport(state.flightId, reportId, body);
      await loadFlight(true);
    },
    [delayService, state.flightId, loadFlight],
  );

  const activeEmergency = state.emergencies.find((e) => e.isActive) ?? null;

  const value = useMemo(
    () => ({
      flight: state.flight,
      loadsheets: state.loadsheets,
      events: state.events,
      emergencies: state.emergencies,
      emergenciesLoadFailed: state.emergenciesLoadFailed,
      activeEmergency,
      diversion: state.diversion,
      delayRequest: state.delayRequest,
      gsxSettings: state.gsxSettings,
      groundHandling,
      transponderStatus: state.transponderStatus,
      loading: state.loading,
      connectionStatus: state.connectionStatus,
      setFlightId,
      reconnect,
      reload: () => loadFlight(true),
      checkIn,
      reportPredictedTimes,
      startBoarding,
      finishBoarding,
      reportOffBlock,
      reportTakeoff,
      reportArrival,
      reportOnBlock,
      startOffboarding,
      finishOffboarding,
      close,
      cancel,
      declareEmergency,
      updateEmergency,
      resolveEmergency,
      reportDiversion,
      updateDiversion,
      fileDelayReport,
      removeDelayReport,
      acceptDelayReport,
      rejectDelayReport,
    }),
    [
      state.flight,
      state.loadsheets,
      state.events,
      state.emergencies,
      state.emergenciesLoadFailed,
      activeEmergency,
      state.diversion,
      state.delayRequest,
      state.gsxSettings,
      groundHandling,
      state.transponderStatus,
      state.loading,
      state.connectionStatus,
      setFlightId,
      reconnect,
      loadFlight,
      checkIn,
      reportPredictedTimes,
      startBoarding,
      finishBoarding,
      reportOffBlock,
      reportTakeoff,
      reportArrival,
      reportOnBlock,
      startOffboarding,
      finishOffboarding,
      close,
      cancel,
      declareEmergency,
      updateEmergency,
      resolveEmergency,
      reportDiversion,
      updateDiversion,
      fileDelayReport,
      removeDelayReport,
      acceptDelayReport,
      rejectDelayReport,
    ],
  );

  useModalSkyTimezone(state.flight?.departureAirport.timezone);

  return <TrackedFlightContext.Provider value={value}>{children}</TrackedFlightContext.Provider>;
};

export const useTrackedFlight = () => {
  const ctx = useContext(TrackedFlightContext);
  if (!ctx) throw new Error("useTrackedFlight must be used within a TrackedFlightProvider");
  return ctx;
};
