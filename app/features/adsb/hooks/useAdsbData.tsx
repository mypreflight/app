import React, { createContext, type ReactNode, useCallback, useContext, useEffect, useReducer } from "react";
import { mergeTrack } from "~/features/adsb/model/calculation/mergeTrack.calculation";
import type { FlightPathElement } from "~/features/flight";
import { usePublicApi } from "~/shared/api/usePublicApi";

type State = {
  callsign: string | null;
  flightPath: FlightPathElement[];
  lastRequestedAt: Date | null;
  loading: boolean;
};

const initialState: State = {
  callsign: null,
  flightPath: [],
  lastRequestedAt: null,
  loading: false,
};

type Action =
  | { type: "SET_PATH_ELEMENTS"; payload: { callsign: string; flightPath: FlightPathElement[] } }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_CALLSIGN"; payload: string | null };

const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: action.payload };
    case "SET_PATH_ELEMENTS":
      if (action.payload.callsign !== state.callsign) {
        return state;
      }

      return {
        ...state,
        flightPath: mergeTrack(state.flightPath, action.payload.flightPath),
        lastRequestedAt: new Date(),
      };
    case "SET_CALLSIGN":
      if (action.payload === state.callsign) {
        return state;
      }

      return { ...state, callsign: action.payload, flightPath: [] };
    default:
      return state;
  }
};

type AdsbContextType = State & {
  setCallsign(callsign: string): void;
  loadFlightPath: () => Promise<void>;
};

const UseAdsbData = createContext<AdsbContextType>({
  callsign: null,
  flightPath: [],
  lastRequestedAt: null,
  setCallsign: () => {},
  loadFlightPath: async () => {},
  loading: false,
});

type AdsbProviderProps = {
  children: ReactNode;
};

export const AdsbProvider = ({ children }: AdsbProviderProps) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { adsbService } = usePublicApi();

  const setCallsign = useCallback((callsign: string) => {
    dispatch({ type: "SET_CALLSIGN", payload: callsign });
  }, []);

  const loadFlightPath = useCallback(async () => {
    const callsign = state.callsign;
    if (!callsign) return;
    dispatch({ type: "SET_LOADING", payload: true });
    const flightPath = await adsbService.getRecordsByCallsign(callsign);
    dispatch({ type: "SET_PATH_ELEMENTS", payload: { callsign, flightPath } });
    dispatch({ type: "SET_LOADING", payload: false });
  }, [adsbService, state.callsign]);

  useEffect(() => {
    if (state.callsign) {
      loadFlightPath();
    }
  }, [loadFlightPath, state.callsign]);

  return (
    <UseAdsbData.Provider
      value={{
        callsign: state.callsign,
        flightPath: state.flightPath,
        lastRequestedAt: state.lastRequestedAt,
        loading: state.loading,
        setCallsign,
        loadFlightPath,
      }}
    >
      {children}
    </UseAdsbData.Provider>
  );
};

export const useAdsbData = () => {
  const ctx = useContext(UseAdsbData);
  if (!ctx) throw new Error("useAdsbApi must be used within a UseAdsbData");
  return ctx;
};
