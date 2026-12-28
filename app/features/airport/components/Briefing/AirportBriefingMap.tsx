import L from "leaflet";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  LuArrowUp,
  LuBuilding2,
  LuConstruction,
  LuDoorOpen,
  LuMaximize2,
  LuMinimize2,
  LuPlaneLanding,
  LuSquareParking,
} from "react-icons/lu";
import { MapContainer, Popup, useMap, useMapEvents } from "react-leaflet";
import { twMerge } from "tailwind-merge";
import { ClosurePopupCard } from "~/features/airport/components/Briefing/ClosurePopupCard";
import { RunwayPopupCard } from "~/features/airport/components/Briefing/RunwayPopupCard";
import { StandPopupCard } from "~/features/airport/components/Briefing/StandPopupCard";
import { UndrawnClosures } from "~/features/airport/components/Briefing/UndrawnClosures";
import { CompassButton } from "~/features/airport/components/Map/CompassButton";
import { TrafficArrows } from "~/features/airport/components/Map/TrafficArrows";
import { useMapTurnGestures } from "~/features/airport/hooks/useMapTurn";
import type { Airport } from "~/features/airport/model/airport.model";
import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import {
  closedEnd,
  closuresOf,
  countNotamClosures,
  withoutClosedRunways,
  withoutNotamClosures,
} from "~/features/airport/model/calculation/groundClosures.calculation";
import { ClosureFacility, type ClosureSource, type ReportedClosures } from "~/features/airport/model/closure.model";
import type { Wind } from "~/features/airport/model/wind.model";
import { AirportChart } from "~/features/airport-map/components/AirportChart";
import { ChartMovement } from "~/features/airport-map/components/ChartMovement";
import { ChartRunways } from "~/features/airport-map/components/ChartRunways";
import { ChartSheets } from "~/features/airport-map/components/ChartSheets";
import { useClosedGround } from "~/features/airport-map/hooks/useClosedGround";
import type { AirportMap } from "~/features/airport-map/model/airportMap.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { AirportShapePolygon } from "~/features/flight/components/Map/Element/AirportShapePolygon";
import { RUNWAYS_PANE, TERMINALS_PANE, YOUR_STAND_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { MapResizeHandler } from "~/features/flight/components/Map/Element/MapResizeHandler";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import { RunwayStatusLayer } from "~/features/flight/components/Map/Element/RunwayStatusLayer";
import { TerminalPolygons } from "~/features/flight/components/Map/Element/TerminalPolygons";
import { YourStandMarker } from "~/features/flight/components/Map/Element/YourStandMarker";
import {
  assignedRunwayIds,
  runwaysConfirmedByAtis,
} from "~/features/flight/model/calculation/pinnedAirports.calculation";
import type { FlightRunway, FlightStand } from "~/features/flight/model/pinnedAirports.model";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import { computeRunwayLines } from "~/features/runway/model/calculation/runwayPairs.calculation";
import type { Terminal } from "~/features/terminal";
import { mapTurn } from "~/shared/lib/mapTurn";
import { padZero } from "~/shared/lib/time";
import { MapControlReading, MapRoundButton, MapZoomControl } from "~/shared/ui/Map/MapControl";
import { MapFilters } from "~/shared/ui/Map/MapFilters";
import { type MapFilterTile, MapFilterTiles } from "~/shared/ui/Map/MapFilterTiles";

export type BriefingMapLayer = "runways" | "terminals" | "parkingPositions" | "gates";

type GroundFilter = BriefingMapLayer | "notamClosures";

const GROUND_FILTERS: MapFilterTile<GroundFilter>[] = [
  { key: "runways", label: "Runways", icon: LuPlaneLanding },
  { key: "terminals", label: "Terminals", icon: LuBuilding2 },
  { key: "parkingPositions", label: "Stands", icon: LuSquareParking },
  { key: "gates", label: "Gates", icon: LuDoorOpen },
  { key: "notamClosures", label: "NOTAM closures", icon: LuConstruction },
];

const DEFAULT_LAYERS: BriefingMapLayer[] = ["runways", "terminals", "parkingPositions"];
const CLOSE_UP_FILTERS: GroundFilter[] = ["parkingPositions", "gates"];
const STAND_ZOOM = 16;
const NO_LOCATION_EXTENT_METERS = 4000;
const FIT_PADDING = 32;
const POPUP_PADDING = 16;
const POPUP_WIDTH = 232;
const CLOSURE_POPUP_WIDTH = 300;
const NO_RUNWAYS: string[] = [];
const NO_RUNWAYS_IN_USE: RunwaysInUse = { arrival: [], departure: [] };

type Props = {
  airport: Airport;
  runways: Runway[];
  terminals: Terminal[];
  groundMap: AirportMap | null;
  runwaysInUse: RunwaysInUse;
  hasAtis: boolean;
  closures: ReportedClosures;
  wind: Wind | null;
  standNote: string | null;
  assignedStand: FlightStand | null;
  flightRunways: FlightRunway[];
  initialLayers?: BriefingMapLayer[];
  coveredStart?: number;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  /** Opens the ATIS or the NOTAM that closes something, where the page shows them. */
  onOpenSource?: (source: ClosureSource) => void;
  renderStandActions?: (parkingPosition: ParkingPosition) => ReactNode;
  renderRunwayActions?: (runway: Runway) => ReactNode;
  /** What the map follows, under its layers in the filters. */
  follow?: ReactNode;
  /** A search over the map, above its layers. */
  search?: ReactNode;
  className?: string;
  /** Drawn over the chart, inside the map: the aircraft while it taxies. */
  children?: ReactNode;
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
  map.invalidateSize();
  map.fitBounds(bounds, { ...padding, animate: false });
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

type ZoomReachedProps = {
  zoom: number;
  onChange: (isReached: boolean) => void;
};

function ZoomReached({ zoom, onChange }: ZoomReachedProps) {
  const map = useMap();
  const report = () => onChange(map.getZoom() >= zoom);

  useMapEvents({ zoomend: report });
  useEffect(() => onChange(map.getZoom() >= zoom), [map, zoom, onChange]);

  return null;
}

type WindBadgeProps = {
  wind: Wind;
  map: L.Map | null;
};

function WindBadge({ wind: { direction, speed }, map }: WindBadgeProps) {
  const arrow = useRef<HTMLSpanElement>(null);

  /** The badge stays level while the map turns, so its arrow turns with the runways. */
  useEffect(() => {
    if (map === null) return;
    const point = () => {
      if (arrow.current === null) return;
      arrow.current.style.transform = direction === null ? "" : `rotate(${direction + 180 + mapTurn(map)}deg)`;
    };
    point();
    map.on("turn", point);

    return () => {
      map.off("turn", point);
    };
  }, [map, direction]);

  const label =
    direction === null
      ? `Wind variable ${speed} knots`
      : `Wind from ${padZero(direction, 3)} degrees at ${speed} knots`;

  return (
    <MapControlReading>
      <span ref={arrow} aria-hidden>
        <LuArrowUp className="size-4" />
      </span>
      <span aria-hidden className="font-mono font-bold text-gray-900 dark:text-white">
        {direction === null ? "VRB" : `${padZero(direction, 3)}°`} {speed}
        <span className="font-medium text-gray-500 dark:text-gray-400">kt</span>
      </span>
      <span className="sr-only">{label}</span>
    </MapControlReading>
  );
}

type SelectedRunway = {
  runway: Runway;
  position: L.LatLng;
  pickedAt: number;
};

type SelectedTaxiway = {
  ref: string;
  position: L.LatLngTuple;
  pickedAt: number;
};

export function AirportBriefingMap({
  airport,
  runways,
  terminals,
  groundMap,
  runwaysInUse: reportedInUse,
  hasAtis,
  closures: reported,
  wind,
  standNote,
  assignedStand,
  flightRunways,
  initialLayers = DEFAULT_LAYERS,
  coveredStart = 0,
  isExpanded = false,
  onToggleExpand,
  onOpenSource,
  renderStandActions,
  renderRunwayActions,
  follow,
  search,
  className,
  children,
}: Props) {
  const [map, setMap] = useState<L.Map | null>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  useMapTurnGestures(map, frame, coveredStart);
  const [layers, setLayers] = useState<BriefingMapLayer[]>(initialLayers);
  const [showsNotamClosures, setShowsNotamClosures] = useState(true);
  const closures = useMemo(
    () => (showsNotamClosures ? reported : withoutNotamClosures(reported)),
    [reported, showsNotamClosures],
  );
  const closedRunwayIds = useClosedGround(null, runways, reported.closures).runwayIds;
  const runwaysInUse = useMemo(
    () => (showsNotamClosures ? reportedInUse : withoutClosedRunways(reportedInUse, closedRunwayIds)),
    [reportedInUse, closedRunwayIds, showsNotamClosures],
  );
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
  const counts: Record<GroundFilter, number | undefined> = {
    runways: computeRunwayLines(runways).length,
    terminals: terminals.length,
    parkingPositions: groundMap?.stands.length,
    gates: groundMap?.gateCount,
    notamClosures: reported.isMissingNotams ? undefined : countNotamClosures(reported),
  };
  const isOn = (filter: GroundFilter) => (filter === "notamClosures" ? showsNotamClosures : shows(filter));
  const setFilter = (filter: GroundFilter, isShown: boolean) => {
    if (filter === "notamClosures") {
      setShowsNotamClosures(isShown);
      return;
    }
    setLayers((current) => [...current.filter((each) => each !== filter), ...(isShown ? [filter] : [])]);
  };
  const expandLabel = isExpanded ? "Narrow the map" : "Widen the map";
  const [selectedStandId, setSelectedStandId] = useState<string | null>(null);
  const [selectedRunway, setSelectedRunway] = useState<SelectedRunway | null>(null);
  const [selectedTaxiway, setSelectedTaxiway] = useState<SelectedTaxiway | null>(null);
  const closed = useClosedGround(groundMap, runways, closures.closures);
  const stands = groundMap?.stands ?? [];
  const selectedStand = stands.find(({ id }) => id === selectedStandId) ?? null;
  const closeStand = () => setSelectedStandId(null);
  const closeStandIf = (id: string) => setSelectedStandId((current) => (current === id ? null : current));
  const selectStand = (id: string) => {
    setSelectedRunway(null);
    setSelectedTaxiway(null);
    setSelectedStandId(id);
  };
  const selectRunway = (runway: Runway, position: L.LatLng) => {
    setSelectedStandId(null);
    setSelectedTaxiway(null);
    setSelectedRunway({ runway, position, pickedAt: Date.now() });
  };
  const selectClosedRunway = (ends: Runway[], position: L.LatLng) => {
    const runway = closedEnd(closures.closures, ends, position);
    if (runway !== null) selectRunway(runway, position);
  };
  const closeRunwayIf = (pickedAt: number) =>
    setSelectedRunway((current) => (current?.pickedAt === pickedAt ? null : current));
  const closeTaxiwayIf = (pickedAt: number) =>
    setSelectedTaxiway((current) => (current?.pickedAt === pickedAt ? null : current));
  const selectTaxiway = (ref: string, position: L.LatLngTuple) => {
    setSelectedStandId(null);
    setSelectedRunway(null);
    setSelectedTaxiway((current) => (current?.ref === ref ? null : { ref, position, pickedAt: Date.now() }));
  };
  const runwayClosures =
    selectedRunway === null
      ? []
      : closuresOf(closures.closures, ClosureFacility.Runway, selectedRunway.runway.designator);
  const taxiwayClosures =
    selectedTaxiway === null ? [] : closuresOf(closures.closures, ClosureFacility.Taxiway, selectedTaxiway.ref);
  const standClosures =
    selectedStand === null ? [] : closuresOf(closures.closures, ClosureFacility.Stand, selectedStand.name);
  const popupWidth =
    [...runwayClosures, ...taxiwayClosures, ...standClosures].length > 0 ? CLOSURE_POPUP_WIDTH : POPUP_WIDTH;
  const yourStand = stands.find(({ id }) => id === assignedStand?.parkingPositionId) ?? null;

  const chart = groundMap !== null && (
    <ChartSheets>
      <AirportShapePolygon airport={airport} />
      <AirportChart
        airport={airport}
        map={groundMap}
        runways={runways}
        bounds={bounds}
        arrivalsInUse={hasAtis ? runwaysInUse.arrival : NO_RUNWAYS}
        arrivalRunwayId={flightRunways.find(({ end }) => end === "arrival")?.runwayId ?? null}
        ownStandId={yourStand?.id ?? null}
        showsRunways={shows("runways")}
        showsTerminals={shows("terminals")}
        showsStands={shows("parkingPositions")}
        showsGates={shows("gates")}
        onSelectStand={selectStand}
        closed={closed}
        selectedTaxiway={selectedTaxiway?.ref ?? null}
        onSelectTaxiway={selectTaxiway}
      />
      <AirportPaneLayer pane={TERMINALS_PANE}>
        {shows("terminals") && <TerminalPolygons terminals={terminals} />}
      </AirportPaneLayer>
      {shows("runways") && (
        <AirportPaneLayer pane={RUNWAYS_PANE}>
          <ChartRunways
            runways={runways}
            closedRunwayIds={closed.runwayIds}
            confirmedRunwayIds={confirmedRunwayIds}
            flightRunwayIds={assignedRunwayIds(flightRunways)}
            inUseRunwayIds={hasAtis ? [...runwaysInUse.arrival, ...runwaysInUse.departure] : []}
            selectedRunwayId={selectedRunway?.runway.id ?? null}
            onSelectClosed={selectClosedRunway}
          />
        </AirportPaneLayer>
      )}
      {shows("runways") && (
        <TrafficArrows
          runways={runways}
          runwaysInUse={hasAtis ? runwaysInUse : NO_RUNWAYS_IN_USE}
          closedRunwayIds={closed.runwayIds}
        />
      )}
      {shows("runways") && (
        <RunwayStatusLayer
          runways={runways}
          runwaysInUse={runwaysInUse}
          closedRunwayIds={closed.runwayIds}
          atis={hasAtis ? "reported" : "missing"}
          confirmedRunwayIds={confirmedRunwayIds}
          flightRunwayIds={assignedRunwayIds(flightRunways)}
          paintsNumbers
          onSelectRunway={selectRunway}
        />
      )}
      {selectedRunway !== null && (
        <Popup
          key={selectedRunway.pickedAt}
          position={selectedRunway.position}
          className="map-stand-popup map-runway-popup"
          closeButton={false}
          offset={[0, -14]}
          minWidth={popupWidth}
          maxWidth={popupWidth}
          autoPanPaddingTopLeft={popupCorner}
          autoPanPaddingBottomRight={[POPUP_PADDING, POPUP_PADDING]}
          eventHandlers={{ remove: () => closeRunwayIf(selectedRunway.pickedAt) }}
        >
          <RunwayPopupCard
            runway={selectedRunway.runway}
            closures={runwayClosures}
            onOpenSource={onOpenSource}
            hasAtis={hasAtis}
            runwaysInUse={reportedInUse}
            actions={renderRunwayActions?.(selectedRunway.runway)}
            onClose={() => setSelectedRunway(null)}
          />
        </Popup>
      )}
      {selectedTaxiway !== null && taxiwayClosures.length > 0 && (
        <Popup
          key={selectedTaxiway.pickedAt}
          position={selectedTaxiway.position}
          className="map-stand-popup"
          closeButton={false}
          offset={[0, -6]}
          minWidth={popupWidth}
          maxWidth={popupWidth}
          autoPanPaddingTopLeft={popupCorner}
          autoPanPaddingBottomRight={[POPUP_PADDING, POPUP_PADDING]}
          eventHandlers={{ remove: () => closeTaxiwayIf(selectedTaxiway.pickedAt) }}
        >
          <ClosurePopupCard
            kind="Taxiway"
            name={selectedTaxiway.ref}
            closures={taxiwayClosures}
            onOpenSource={onOpenSource}
            onClose={() => setSelectedTaxiway(null)}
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
          minWidth={popupWidth}
          maxWidth={popupWidth}
          autoPanPaddingTopLeft={popupCorner}
          autoPanPaddingBottomRight={[POPUP_PADDING, POPUP_PADDING]}
          eventHandlers={{ remove: () => closeStandIf(selectedStand.id) }}
        >
          <StandPopupCard
            parkingPosition={selectedStand}
            closures={standClosures}
            onOpenSource={onOpenSource}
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
    </ChartSheets>
  );

  return (
    <div
      ref={setFrame}
      className={twMerge(
        "airport-chart relative isolate h-full min-h-72 overflow-hidden bg-gray-100 dark:bg-gray-900",
        className,
      )}
    >
      <MapContainer
        key={`${airport.id}-${runways.length}-${terminals.length}`}
        ref={setMap}
        bounds={bounds}
        boundsOptions={padding}
        scrollWheelZoom={true}
        zoomSnap={0}
        zoomControl={false}
        attributionControl={false}
        className="z-0 h-full w-full"
      >
        <MapTileLayer />
        <MapWorldConstraint />
        <ChartMovement />
        <ZoomReached zoom={STAND_ZOOM} onChange={setStandsReachable} />
        {chart}
        {children}
        <FitOnceSized bounds={bounds} padding={padding} />
        <MapResizeHandler />
      </MapContainer>

      <div
        style={{ insetInlineStart: coveredStart + 12 }}
        className="pointer-events-none absolute top-3 z-20 flex w-88 max-w-[calc(100%-1.5rem)] flex-col items-start gap-2 [&>*]:pointer-events-auto"
      >
        {search !== undefined && <div className="w-full">{search}</div>}
        {groundMap !== null && (
          <UndrawnClosures
            undrawn={closed.undrawn}
            unread={closures.unread}
            isMissingNotams={closures.isMissingNotams}
            onOpenSource={onOpenSource}
          />
        )}
      </div>

      <div
        style={{ insetInlineStart: coveredStart + 12 }}
        className="absolute bottom-3 z-10 flex flex-col items-start gap-2"
      >
        {standNote !== null && <MapControlReading>{standNote}</MapControlReading>}
        {wind !== null && <WindBadge wind={wind} map={map} />}
      </div>

      <div className="absolute end-3 bottom-3 z-10 flex flex-col items-center gap-2">
        <CompassButton map={map} coveredStart={coveredStart} />
        {onToggleExpand !== undefined && (
          <MapRoundButton
            aria-label={expandLabel}
            title={expandLabel}
            aria-pressed={isExpanded}
            onClick={onToggleExpand}
          >
            {isExpanded ? <LuMinimize2 aria-hidden /> : <LuMaximize2 aria-hidden />}
          </MapRoundButton>
        )}
        <MapFilters zoom={<MapZoomControl onZoomIn={() => map?.zoomIn()} onZoomOut={() => map?.zoomOut()} />}>
          <MapFilterTiles
            title="On the map"
            tiles={GROUND_FILTERS.map((tile) => ({
              ...tile,
              count: counts[tile.key],
              hint: CLOSE_UP_FILTERS.includes(tile.key) && isOn(tile.key) && !standsReachable ? "close up" : undefined,
            }))}
            isOn={isOn}
            onChange={setFilter}
            className="*:last:odd:col-span-2"
          />
          {follow}
        </MapFilters>
      </div>
    </div>
  );
}
