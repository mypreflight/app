import { LuCircleDashed, LuHexagon, LuRoute, LuSpline, LuWaypoints } from "react-icons/lu";
import {
  type AirspaceSettings,
  type FlightDataSettings,
  type MapMode,
  type MapSettings,
  useMapSettings,
} from "~/app-state/useMapSettings";
import type { MapProjection } from "~/features/flight/hooks/useMapProjection";
import type { MapType } from "~/features/flight/hooks/useMapType";
import { OceanicTrackKey } from "~/features/oceanic-track/components/OceanicTrackKey";
import { VATSPY_DATA_PROJECT } from "~/shared/ui/Map/MapAttribution";
import { FILTER_LABEL, MapFilterChoice } from "~/shared/ui/Map/MapFilterChoice";
import { MapFilters } from "~/shared/ui/Map/MapFilters";
import { type MapFilterTile, MapFilterTiles } from "~/shared/ui/Map/MapFilterTiles";

type Props = {
  className?: string;
  projection?: MapProjection;
  onProjectionChange?: (projection: MapProjection) => void;
  mapType?: MapType;
  onMapTypeChange?: (type: MapType) => void;
  hasFiledRoute?: boolean;
  hasEtopsRings?: boolean;
};

type FollowValue = MapSettings["centerOn"] | "off";
type FlightDataKey = keyof FlightDataSettings;
type AirspaceKey = keyof AirspaceSettings;
type LayerKey = FlightDataKey | AirspaceKey;

const FOLLOWS: { value: FollowValue; label: string }[] = [
  { value: "route", label: "Route" },
  { value: "flown", label: "Flown" },
  { value: "aircraft", label: "Aircraft" },
  { value: "departure", label: "Departure" },
  { value: "destination", label: "Destination" },
  { value: "off", label: "Off" },
];

const PROJECTIONS: { value: MapProjection; label: string }[] = [
  { value: "mercator", label: "Mercator" },
  { value: "globe", label: "Globe" },
];

const TYPES: { value: MapType; label: string }[] = [
  { value: "basic", label: "Basic" },
  { value: "professional", label: "Professional" },
];

const MODES: { value: MapMode; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "manual", label: "Manual" },
];

const AIRSPACE: MapFilterTile<AirspaceKey>[] = [
  { key: "firDisplay", label: "FIRs", icon: LuHexagon },
  { key: "natDisplay", label: "NATs", icon: LuWaypoints },
  { key: "pacotsDisplay", label: "PACOTS", icon: LuWaypoints },
];

const NOTE = "mx-1.5 text-xs text-gray-600 dark:text-gray-400";
const THREE = "grid-cols-3";

/** The filters of a route's map: how it is drawn, what it follows and what lies on it. */
export function RouteMapFilters({
  className = "absolute end-3 bottom-3 z-20",
  projection,
  onProjectionChange,
  mapType,
  onMapTypeChange,
  hasFiledRoute = false,
  hasEtopsRings = false,
}: Props) {
  const { mapSettings, updateMapSettings, intent, setMode } = useMapSettings();

  const follow: FollowValue = mapSettings.autoCenter ? mapSettings.centerOn : "off";
  const modeAfterEdit: MapMode = intent === null ? mapSettings.mode : "manual";
  const followsIntent = intent !== null && mapSettings.mode === "auto";

  const selectFollow = (value: FollowValue) => {
    if (value === "off") {
      updateMapSettings({ ...mapSettings, mode: modeAfterEdit, autoCenter: false });
      return;
    }
    updateMapSettings({ ...mapSettings, mode: modeAfterEdit, centerOn: value, autoCenter: true });
  };

  const flightData: MapFilterTile<FlightDataKey>[] = [
    { key: "greatCircleDisplay", label: "Great circle", icon: LuSpline },
    {
      key: "routeDisplay",
      label: "Flight route",
      icon: LuRoute,
      unavailable: hasFiledRoute ? undefined : "This flight has no filed route waypoints",
    },
    {
      key: "etopsDisplay",
      label: "ETP rings",
      icon: LuCircleDashed,
      unavailable: hasEtopsRings ? undefined : "This flight has no ETOPS plan",
    },
  ];

  const layers = {
    isOn: (key: LayerKey) => mapSettings[key] !== "hide",
    onChange: (key: LayerKey, isOn: boolean) =>
      updateMapSettings({ ...mapSettings, mode: modeAfterEdit, [key]: isOn ? "show" : "hide" }),
    isDimmed: (key: LayerKey) => mapSettings[key] === "dim",
    onDim: (key: LayerKey, isDimmed: boolean) =>
      updateMapSettings({ ...mapSettings, mode: modeAfterEdit, [key]: isDimmed ? "dim" : "show" }),
  };

  return (
    <MapFilters className={className} isWide={true}>
      <div className="flex flex-col gap-1.5">
        <p aria-hidden className={FILTER_LABEL}>
          Flight data
        </p>
        <MapFilterTiles title="Flight data" tiles={flightData} className={THREE} {...layers} />
      </div>
      <div className="flex flex-col gap-1.5">
        <p aria-hidden className={FILTER_LABEL}>
          Airspace
        </p>
        <MapFilterTiles title="Airspace" tiles={AIRSPACE} className={THREE} {...layers} />
        {mapSettings.firDisplay !== "hide" && (
          <p className={NOTE}>
            FIRs from{" "}
            <a href={VATSPY_DATA_PROJECT.href} target="_blank" rel="noreferrer" className="underline">
              {VATSPY_DATA_PROJECT.label}
            </a>
            , {VATSPY_DATA_PROJECT.license}
          </p>
        )}
        {(mapSettings.natDisplay !== "hide" || mapSettings.pacotsDisplay !== "hide") && <OceanicTrackKey />}
      </div>
      <MapFilterChoice
        title="Follow"
        value={follow}
        options={FOLLOWS}
        onChange={selectFollow}
        className="grid grid-cols-3"
      />
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {intent !== null && (
          <MapFilterChoice title="Mode" label="Map mode" value={mapSettings.mode} options={MODES} onChange={setMode} />
        )}
        {projection !== undefined && onProjectionChange !== undefined && (
          <MapFilterChoice
            title="Projection"
            label="Map projection"
            value={projection}
            options={PROJECTIONS}
            onChange={onProjectionChange}
          />
        )}
      </div>
      {followsIntent && <p className={NOTE}>Follows the flight phase: {intent.label}</p>}
      {mapType !== undefined && onMapTypeChange !== undefined && (
        <MapFilterChoice title="Type" label="Map type" value={mapType} options={TYPES} onChange={onMapTypeChange} />
      )}
    </MapFilters>
  );
}
