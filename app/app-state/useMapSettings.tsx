import React, { createContext, type ReactNode, useContext } from "react";
import { useLocalStorage } from "~/shared/hooks/useLocalStorage";

export type FlightDataDisplay = "show" | "dim" | "hide";

export type MapMode = "auto" | "manual";

export type MapView = {
  centerOn: "aircraft" | "route" | "departure" | "destination";
  autoCenter: boolean;
};

export type FlightDataSettings = {
  greatCircleDisplay: FlightDataDisplay;
  routeDisplay: FlightDataDisplay;
  etopsDisplay: FlightDataDisplay;
};

export type AirspaceSettings = {
  firDisplay: FlightDataDisplay;
  natDisplay: FlightDataDisplay;
  pacotsDisplay: FlightDataDisplay;
};

export type MapSettings = MapView &
  FlightDataSettings &
  AirspaceSettings & {
    mode: MapMode;
  };

export type MapIntent = {
  label: string;
  view: MapView;
};

const defaultMapSettings: MapSettings = {
  mode: "auto",
  centerOn: "route",
  autoCenter: false,
  greatCircleDisplay: "show",
  routeDisplay: "show",
  etopsDisplay: "show",
  firDisplay: "hide",
  natDisplay: "hide",
  pacotsDisplay: "hide",
};

function migrate(raw: Partial<MapSettings> & Record<string, unknown>): MapSettings {
  const { oceanicTrackDisplay, ...current } = raw;
  const merged = { ...defaultMapSettings, ...current };
  merged.pacotsDisplay = raw.pacotsDisplay ?? (oceanicTrackDisplay as FlightDataDisplay | undefined) ?? "hide";
  return merged;
}

type ProviderProps = {
  children: ReactNode;
  intent?: MapIntent | null;
};

type MapSettingsContextType = {
  mapSettings: MapSettings;
  updateMapSettings: (settings: MapSettings) => void;
  intent: MapIntent | null;
  setMode: (mode: MapMode) => void;
};

const UseMapSettings = createContext<MapSettingsContextType>({
  mapSettings: defaultMapSettings,
  updateMapSettings: async () => {},
  intent: null,
  setMode: async () => {},
});

export function MapSettingsProvider({ children, intent = null }: ProviderProps) {
  const [settings, setSettings] = useLocalStorage<MapSettings>("map-settings", defaultMapSettings);
  const stored = migrate(settings as Partial<MapSettings> & Record<string, unknown>);
  const followsIntent = stored.mode === "auto" && intent !== null;
  const mapSettings: MapSettings = followsIntent ? { ...stored, ...intent.view, mode: "auto" } : stored;

  const setMode = (mode: MapMode) => setSettings({ ...mapSettings, mode });

  return (
    <UseMapSettings.Provider value={{ mapSettings, updateMapSettings: setSettings, intent, setMode }}>
      {children}
    </UseMapSettings.Provider>
  );
}

export const useMapSettings = () => {
  const ctx = useContext(UseMapSettings);
  if (!ctx) throw new Error("useMapSettings must be used within a MapSettingsProvider");
  return ctx;
};
