import React, { createContext, type ReactNode, useCallback, useContext, useEffect, useReducer } from "react";
import { mergeTrack } from "~/features/adsb/model/calculation/mergeTrack.calculation";
import type { FlightPathElement } from "~/features/flight";
import { usePublicApi } from "~/shared/api/usePublicApi";

type State = {
  flightId: string | null;
  flightPath: FlightPathElement[];
  lastRequestedAt: Date | null;
  loading: boolean;
};

const initialState: State = {
  flightId: null,
  flightPath: [],
  lastRequestedAt: null,
  loading: false,
};

type Action =
  | { type: "SET_PATH_ELEMENTS"; payload: { flightId: string; flightPath: FlightPathElement[] } }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_FLIGHT"; payload: string | null };

const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: action.payload };
    case "SET_PATH_ELEMENTS":
      if (action.payload.flightId !== state.flightId) {
        return state;
      }

      return {
        ...state,
        flightPath: mergeTrack(state.flightPath, action.payload.flightPath),
        lastRequestedAt: new Date(),
      };
    case "SET_FLIGHT":
      if (action.payload === state.flightId) {
        return state;
      }

      return { ...state, flightId: action.payload, flightPath: [] };
    default:
      return state;
  }
};

type AdsbContextType = State & {
  setFlightId(flightId: string): void;
  loadFlightPath: () => Promise<void>;
};

const UseAdsbData = createContext<AdsbContextType>({
  flightId: null,
  flightPath: [],
  lastRequestedAt: null,
  setFlightId: () => {},
  loadFlightPath: async () => {},
  loading: false,
});

type AdsbProviderProps = {
  children: ReactNode;
};

export const AdsbProvider = ({ children }: AdsbProviderProps) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { adsbService } = usePublicApi();

  const setFlightId = useCallback((flightId: string) => {
    dispatch({ type: "SET_FLIGHT", payload: flightId });
  }, []);

  const loadFlightPath = useCallback(async () => {
    const flightId = state.flightId;
    if (!flightId) return;
    dispatch({ type: "SET_LOADING", payload: true });
    const flightPath = await adsbService.getLiveTrack(flightId);
    dispatch({ type: "SET_PATH_ELEMENTS", payload: { flightId, flightPath } });
    dispatch({ type: "SET_LOADING", payload: false });
  }, [adsbService, state.flightId]);

  useEffect(() => {
    if (state.flightId) {
      loadFlightPath();
    }
  }, [loadFlightPath, state.flightId]);

  return (
    <UseAdsbData.Provider
      value={{
        flightId: state.flightId,
        flightPath: state.flightPath,
        lastRequestedAt: state.lastRequestedAt,
        loading: state.loading,
        setFlightId,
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
