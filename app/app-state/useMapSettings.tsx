import React, {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useLocalStorage } from "~/shared/hooks/useLocalStorage";

export type FlightDataDisplay = "show" | "dim" | "hide";

export type MapMode = "auto" | "manual";

export type MapView = {
  /** "flown" keeps the departure airport and the aircraft in view, wider as the flight goes on. */
  centerOn: "aircraft" | "flown" | "route" | "departure" | "destination";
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
  /** What the page draws in place of the pilot's own choice; the rest stays as they set it. */
  layers?: Partial<FlightDataSettings & AirspaceSettings>;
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
  /** The map was moved by hand: it stays put, until the page changes what it shows or Auto is chosen again. */
  stopFollowing: () => void;
};

const UseMapSettings = createContext<MapSettingsContextType>({
  mapSettings: defaultMapSettings,
  updateMapSettings: async () => {},
  intent: null,
  setMode: async () => {},
  stopFollowing: () => {},
});

export function MapSettingsProvider({ children, intent = null }: ProviderProps) {
  const [settings, setSettings] = useLocalStorage<MapSettings>("map-settings", defaultMapSettings);
  const stored = migrate(settings as Partial<MapSettings> & Record<string, unknown>);
  const [letGoOf, setLetGoOf] = useState<MapIntent | null>(null);
  const followsIntent = stored.mode === "auto" && intent !== null;
  const isLetGo = followsIntent && letGoOf === intent;
  const shown: MapSettings = followsIntent ? { ...stored, ...intent.view, ...intent.layers } : stored;
  const mapSettings: MapSettings = isLetGo ? { ...shown, mode: "manual", autoCenter: false } : shown;

  const setMode = (mode: MapMode) => {
    setLetGoOf(null);
    setSettings({ ...stored, centerOn: mapSettings.centerOn, autoCenter: mapSettings.autoCenter, mode });
  };
  const letGo = () => {
    if (!mapSettings.autoCenter) return;
    if (followsIntent) {
      setLetGoOf(intent);
      return;
    }
    setSettings({ ...stored, autoCenter: false });
  };
  const latestLetGo = useRef(letGo);
  const stopFollowing = useCallback(() => latestLetGo.current(), []);

  useLayoutEffect(() => {
    latestLetGo.current = letGo;
  });

  return (
    <UseMapSettings.Provider value={{ mapSettings, updateMapSettings: setSettings, intent, setMode, stopFollowing }}>
      {children}
    </UseMapSettings.Provider>
  );
}

export const useMapSettings = () => {
  const ctx = useContext(UseMapSettings);
  if (!ctx) throw new Error("useMapSettings must be used within a MapSettingsProvider");
  return ctx;
};
