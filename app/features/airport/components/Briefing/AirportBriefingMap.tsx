import L from "leaflet";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { LuArrowUp, LuMaximize2, LuMinimize2, LuMinus, LuPlus } from "react-icons/lu";
import { MapContainer, Popup, useMap, useMapEvents } from "react-leaflet";
import { twMerge } from "tailwind-merge";
import { RunwayPopupCard } from "~/features/airport/components/Briefing/RunwayPopupCard";

import { StandPopupCard } from "~/features/airport/components/Briefing/StandPopupCard";
import type { Airport } from "~/features/airport/model/airport.model";
import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import type { Wind } from "~/features/airport/model/wind.model";
import { AirportChart } from "~/features/airport-map/components/AirportChart";
import { ChartMovement } from "~/features/airport-map/components/ChartMovement";
import { ChartRunways } from "~/features/airport-map/components/ChartRunways";
import { ChartSheets } from "~/features/airport-map/components/ChartSheets";
import type { AirportMap } from "~/features/airport-map/model/airportMap.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { AirportShapePolygon } from "~/features/flight/components/Map/Element/AirportShapePolygon";
import {
  RUNWAYS_PANE,
  STANDS_PANE,
  TERMINALS_PANE,
  YOUR_STAND_PANE,
} from "~/features/flight/components/Map/Element/airportPanes";
import { GateMarkers } from "~/features/flight/components/Map/Element/GateMarkers";
import { MapResizeHandler } from "~/features/flight/components/Map/Element/MapResizeHandler";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import { ParkingPositionMarkers } from "~/features/flight/components/Map/Element/ParkingPositionMarkers";
import { RunwayLines } from "~/features/flight/components/Map/Element/RunwayLines";
import { RunwayStatusLayer } from "~/features/flight/components/Map/Element/RunwayStatusLayer";
import { TerminalPolygons } from "~/features/flight/components/Map/Element/TerminalPolygons";
import { YourStandMarker } from "~/features/flight/components/Map/Element/YourStandMarker";
import {
  assignedRunwayIds,
  runwaysConfirmedByAtis,
} from "~/features/flight/model/calculation/pinnedAirports.calculation";
import type { FlightRunway, FlightStand } from "~/features/flight/model/pinnedAirports.model";
import type { Gate } from "~/features/gate";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import { computeRunwayLines } from "~/features/runway/model/calculation/runwayPairs.calculation";
import type { Terminal } from "~/features/terminal";
import { padZero } from "~/shared/lib/time";

export type BriefingMapLayer = "runways" | "terminals" | "parkingPositions" | "gates";

const LAYERS: BriefingMapLayer[] = ["runways", "terminals", "parkingPositions", "gates"];

const LAYER_NAMES: Record<BriefingMapLayer, string> = {
  runways: "Runways",
  terminals: "Terminals",
  parkingPositions: "Stands",
  gates: "Gates",
};

const DEFAULT_LAYERS: BriefingMapLayer[] = ["runways", "terminals", "parkingPositions"];
export const STAND_ZOOM = 15;
const CHART_STAND_ZOOM = 16;
const NO_LOCATION_EXTENT_METERS = 4000;
const FIT_PADDING = 32;
const POPUP_PADDING = 16;

const CONTROL =
  "flex size-8 cursor-pointer items-center justify-center text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-gray-200 dark:hover:bg-gray-800";

type Props = {
  airport: Airport;
  runways: Runway[];
  terminals: Terminal[];
  parkingPositions: ParkingPosition[];
  gates: Gate[];
  groundMap?: AirportMap | null;
  runwaysInUse: RunwaysInUse;
  hasAtis: boolean;
  closedRunwayIds: string[];
  wind: Wind | null;
  standNote: string | null;
  assignedStand: FlightStand | null;
  flightRunways: FlightRunway[];
  initialLayers?: BriefingMapLayer[];
  coveredStart?: number;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  renderStandActions?: (parkingPosition: ParkingPosition) => ReactNode;
  renderRunwayActions?: (runway: Runway) => ReactNode;
  className?: string;
};

function fitBounds(airport: Airport, runways: Runway[], terminals: Terminal[]): L.LatLngBounds {
  const points: L.LatLngTuple[] = [
    ...(airport.shape ?? []).map((p): L.LatLngTuple => [p.latitude, p.longitude]),
    ...computeRunwayLines(runways).flatMap((line) => line.positions),
    ...terminals.flatMap((terminal) => (terminal.shape ?? []).map((p): L.LatLngTuple => [p.latitude, p.longitude])),
  ];

  return points.length === 0
    ? L.latLng(airport.location.latitude, airport.location.longitude).toBounds(NO_LOCATION_EXTENT_METERS)
    : L.latLngBounds(points);
}

type FitOnceSizedProps = {
  bounds: L.LatLngBounds;
  padding: L.FitBoundsOptions;
};

function fitExactly(map: L.Map, bounds: L.LatLngBounds, padding: L.FitBoundsOptions): void {
  const { zoomSnap } = map.options;
  map.options.zoomSnap = 0;
  map.invalidateSize();
  map.fitBounds(bounds, { ...padding, animate: false });
  map.options.zoomSnap = zoomSnap;
}

function FitOnceSized({ bounds, padding }: FitOnceSizedProps) {
  const map = useMap();
  const isFitted = useRef(false);

  useEffect(() => {
    const container = map.getContainer();
    const fitOnce = () => {
      if (isFitted.current || container.clientWidth === 0 || container.clientHeight === 0) {
        return;
      }
      isFitted.current = true;
      fitExactly(map, bounds, padding);
    };
    fitOnce();
    const observer = new ResizeObserver(fitOnce);
    observer.observe(container);

    return () => observer.disconnect();
  }, [map, bounds, padding]);

  return null;
}

type FromZoomProps = {
  zoom: number;
  onVisibleChange: (visible: boolean) => void;
  children: ReactNode;
};

function FromZoom({ zoom, onVisibleChange, children }: FromZoomProps) {
  const map = useMap();
  const [visible, setVisible] = useState(map.getZoom() >= zoom);

  useMapEvents({ zoomend: () => setVisible(map.getZoom() >= zoom) });
  useEffect(() => onVisibleChange(visible), [visible, onVisibleChange]);

  return visible ? children : null;
}

type WindBadgeProps = {
  wind: Wind;
};

function WindBadge({ wind }: WindBadgeProps) {
  const label =
    wind.direction === null
      ? `Wind variable ${wind.speed} knots`
      : `Wind from ${padZero(wind.direction, 3)} degrees at ${wind.speed} knots`;

  return (
    <p className="flex items-center gap-2 rounded-full border border-gray-200 bg-white py-1 ps-1 pe-3 shadow-sm dark:border-gray-700 dark:bg-gray-900">
      <span className="flex size-6 items-center justify-center rounded-full border border-gray-200 dark:border-gray-700">
        <LuArrowUp
          aria-hidden
          className="size-3.5 text-gray-700 dark:text-gray-200"
          style={wind.direction === null ? undefined : { transform: `rotate(${(wind.direction + 180) % 360}deg)` }}
        />
      </span>
      <span aria-hidden className="font-mono text-sm font-bold text-gray-900 dark:text-white">
        {wind.direction === null ? "VRB" : `${padZero(wind.direction, 3)}°`} {wind.speed}
        <span className="text-xs font-medium text-gray-500">kt</span>
      </span>
      <span className="sr-only">{label}</span>
    </p>
  );
}

type SelectedRunway = {
  runway: Runway;
  position: L.LatLng;
};

export function AirportBriefingMap({
  airport,
  runways,
  terminals,
  parkingPositions,
  gates,
  groundMap = null,
  runwaysInUse,
  hasAtis,
  closedRunwayIds,
  wind,
  standNote,
  assignedStand,
  flightRunways,
  initialLayers = DEFAULT_LAYERS,
  coveredStart = 0,
  isExpanded = false,
  onToggleExpand,
  renderStandActions,
  renderRunwayActions,
  className,
}: Props) {
  const [map, setMap] = useState<L.Map | null>(null);
  const [layers, setLayers] = useState<BriefingMapLayer[]>(initialLayers);
  const [standsReachable, setStandsReachable] = useState(false);
  const bounds = useMemo(() => fitBounds(airport, runways, terminals), [airport, runways, terminals]);
  const padding = useMemo(
    (): L.FitBoundsOptions => ({
      paddingTopLeft: [coveredStart + FIT_PADDING, FIT_PADDING],
      paddingBottomRight: [FIT_PADDING, FIT_PADDING],
    }),
    [coveredStart],
  );
  const popupCorner: L.PointTuple = [coveredStart + POPUP_PADDING, POPUP_PADDING];
  const shows = (layer: BriefingMapLayer) => layers.includes(layer);
  const confirmedRunwayIds = hasAtis ? runwaysConfirmedByAtis(flightRunways, runwaysInUse) : [];
  const toggle = (layer: BriefingMapLayer) =>
    setLayers((current) => (current.includes(layer) ? current.filter((each) => each !== layer) : [...current, layer]));
  const Runways = groundMap === null ? RunwayLines : ChartRunways;
  const expandLabel = isExpanded ? "Narrow the map" : "Widen the map";
  const [selectedStandId, setSelectedStandId] = useState<string | null>(null);
  const [selectedRunway, setSelectedRunway] = useState<SelectedRunway | null>(null);
  const stands = groundMap?.stands ?? parkingPositions;
  const selectedStand = stands.find(({ id }) => id === selectedStandId) ?? null;
  const closeStand = () => setSelectedStandId(null);
  const closeStandIf = (id: string) => setSelectedStandId((current) => (current === id ? null : current));
  const selectStand = (id: string) => {
    setSelectedRunway(null);
    setSelectedStandId(id);
  };
  const selectRunway = (runway: Runway, position: L.LatLng) => {
    setSelectedStandId(null);
    setSelectedRunway({ runway, position });
  };
  const closeRunwayIf = (id: string) => setSelectedRunway((current) => (current?.runway.id === id ? null : current));
  const yourStand = stands.find(({ id }) => id === assignedStand?.parkingPositionId) ?? null;

  const layersOnMap = (
    <>
      <AirportShapePolygon airport={airport} />
      {groundMap !== null && (
        <AirportChart
          airport={airport}
          map={groundMap}
          runways={runways}
          bounds={bounds}
          arrivalRunwayId={flightRunways.find(({ end }) => end === "arrival")?.runwayId ?? null}
          ownStandId={yourStand?.id ?? null}
          showsRunways={shows("runways")}
          showsTerminals={shows("terminals")}
          showsStands={shows("parkingPositions")}
          showsGates={shows("gates")}
          onSelectStand={selectStand}
        />
      )}
      <AirportPaneLayer pane={TERMINALS_PANE}>
        {shows("terminals") && (
          <TerminalPolygons terminals={terminals} showLabels={groundMap === null && standsReachable} />
        )}
      </AirportPaneLayer>
      <AirportPaneLayer pane={STANDS_PANE}>
        <FromZoom zoom={groundMap === null ? STAND_ZOOM : CHART_STAND_ZOOM} onVisibleChange={setStandsReachable}>
          {groundMap === null && shows("parkingPositions") && (
            <ParkingPositionMarkers
              parkingPositions={
                yourStand === null ? parkingPositions : parkingPositions.filter(({ id }) => id !== yourStand.id)
              }
              onSelect={({ id }) => selectStand(id)}
            />
          )}
          {groundMap === null && shows("gates") && <GateMarkers gates={gates} />}
        </FromZoom>
      </AirportPaneLayer>
      {shows("runways") && (
        <AirportPaneLayer pane={RUNWAYS_PANE}>
          <Runways
            runways={runways}
            closedRunwayIds={closedRunwayIds}
            confirmedRunwayIds={confirmedRunwayIds}
            flightRunwayIds={assignedRunwayIds(flightRunways)}
            inUseRunwayIds={hasAtis ? [...runwaysInUse.arrival, ...runwaysInUse.departure] : []}
          />
        </AirportPaneLayer>
      )}
      {shows("runways") && (
        <RunwayStatusLayer
          runways={runways}
          runwaysInUse={runwaysInUse}
          closedRunwayIds={closedRunwayIds}
          atis={hasAtis ? "reported" : "missing"}
          confirmedRunwayIds={confirmedRunwayIds}
          flightRunwayIds={assignedRunwayIds(flightRunways)}
          paintsNumbers={groundMap !== null}
          onSelectRunway={selectRunway}
        />
      )}
      {selectedRunway !== null && (
        <Popup
          key={selectedRunway.runway.id}
          position={selectedRunway.position}
          className="map-stand-popup"
          closeButton={false}
          offset={[0, -14]}
          minWidth={232}
          maxWidth={232}
          autoPanPaddingTopLeft={popupCorner}
          autoPanPaddingBottomRight={[POPUP_PADDING, POPUP_PADDING]}
          eventHandlers={{ remove: () => closeRunwayIf(selectedRunway.runway.id) }}
        >
          <RunwayPopupCard
            runway={selectedRunway.runway}
            closed={closedRunwayIds.includes(selectedRunway.runway.id)}
            hasAtis={hasAtis}
            runwaysInUse={runwaysInUse}
            actions={renderRunwayActions?.(selectedRunway.runway)}
            onClose={() => setSelectedRunway(null)}
          />
        </Popup>
      )}
      {selectedStand?.coordinates && (
        <Popup
          key={selectedStand.id}
          position={[selectedStand.coordinates.latitude, selectedStand.coordinates.longitude]}
          className="map-stand-popup"
          closeButton={false}
          offset={[0, -6]}
          minWidth={232}
          maxWidth={232}
          autoPanPaddingTopLeft={popupCorner}
          autoPanPaddingBottomRight={[POPUP_PADDING, POPUP_PADDING]}
          eventHandlers={{ remove: () => closeStandIf(selectedStand.id) }}
        >
          <StandPopupCard
            parkingPosition={selectedStand}
            terminal={terminals.find(({ id }) => id === selectedStand.terminalId) ?? null}
            actions={renderStandActions?.(selectedStand)}
            onClose={closeStand}
          />
        </Popup>
      )}
      <AirportPaneLayer pane={YOUR_STAND_PANE}>
        {yourStand !== null && assignedStand !== null && (
          <YourStandMarker stand={yourStand} end={assignedStand.end} onSelect={() => selectStand(yourStand.id)} />
        )}
      </AirportPaneLayer>
    </>
  );

  return (
    <div
      className={twMerge(
        "relative isolate h-full min-h-72 overflow-hidden bg-gray-100 dark:bg-gray-900",
        groundMap !== null && "airport-chart",
        className,
      )}
    >
      <MapContainer
        key={`${airport.id}-${runways.length}-${terminals.length}`}
        ref={setMap}
        bounds={bounds}
        boundsOptions={padding}
        scrollWheelZoom={true}
        zoomSnap={groundMap === null ? 1 : 0}
        zoomControl={false}
        attributionControl={false}
        className="z-0 h-full w-full"
      >
        <MapTileLayer />
        <MapWorldConstraint />
        {groundMap !== null && <ChartMovement />}
        {groundMap === null ? layersOnMap : <ChartSheets>{layersOnMap}</ChartSheets>}
        <FitOnceSized bounds={bounds} padding={padding} />
        <MapResizeHandler />
      </MapContainer>

      <fieldset
        style={{ insetInlineStart: coveredStart + 12 }}
        className="absolute top-3 z-10 flex rounded-lg border border-gray-200 bg-white p-0.5 shadow-sm dark:border-gray-700 dark:bg-gray-900"
      >
        <legend className="sr-only">Map layers</legend>
        {LAYERS.map((layer) => (
          <button
            key={layer}
            type="button"
            aria-pressed={shows(layer)}
            title={
              layer === "parkingPositions" || layer === "gates"
                ? standsReachable
                  ? undefined
                  : "Shown once you zoom in"
                : undefined
            }
            onClick={() => toggle(layer)}
            className={twMerge(
              "cursor-pointer rounded-md px-2.5 py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-indigo-500",
              shows(layer)
                ? "bg-gray-100 font-medium text-gray-900 dark:bg-gray-800 dark:text-white"
                : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white",
            )}
          >
            {LAYER_NAMES[layer]}
          </button>
        ))}
      </fieldset>

      <div className="absolute end-3 top-3 z-10">
        <div className="flex flex-col divide-y divide-gray-200 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-900">
          <button type="button" aria-label="Zoom in" className={CONTROL} onClick={() => map?.zoomIn()}>
            <LuPlus aria-hidden className="size-4" />
          </button>
          <button type="button" aria-label="Zoom out" className={CONTROL} onClick={() => map?.zoomOut()}>
            <LuMinus aria-hidden className="size-4" />
          </button>
          {onToggleExpand !== undefined && (
            <button
              type="button"
              aria-label={expandLabel}
              title={expandLabel}
              aria-pressed={isExpanded}
              className={CONTROL}
              onClick={onToggleExpand}
            >
              {isExpanded ? (
                <LuMinimize2 aria-hidden className="size-4" />
              ) : (
                <LuMaximize2 aria-hidden className="size-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {wind !== null && (
        <div className="absolute end-3 bottom-3 z-10">
          <WindBadge wind={wind} />
        </div>
      )}

      {standNote !== null && (
        <span className="absolute start-3 bottom-3 z-10 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-sm text-gray-700 shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
          {standNote}
        </span>
      )}
    </div>
  );
}
