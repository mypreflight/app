import L from "leaflet";
import { useMemo, useState } from "react";
import { LuMinus, LuPlus } from "react-icons/lu";
import { MapContainer, Marker } from "react-leaflet";
import { twMerge } from "tailwind-merge";
import type { Airport } from "~/features/airport";
import { useReportedClosures } from "~/features/airport/hooks/useReportedClosures";
import { AirportChart } from "~/features/airport-map/components/AirportChart";
import { ChartMovement } from "~/features/airport-map/components/ChartMovement";
import { ChartRunways } from "~/features/airport-map/components/ChartRunways";
import { ChartSheets } from "~/features/airport-map/components/ChartSheets";
import { useAirportMap } from "~/features/airport-map/hooks/useAirportMap";
import { useClosedGround } from "~/features/airport-map/hooks/useClosedGround";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { AirportShapePolygon } from "~/features/flight/components/Map/Element/AirportShapePolygon";
import { RUNWAYS_PANE, TERMINALS_PANE, YOUR_STAND_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { MapFrame } from "~/features/flight/components/Map/Element/MapFrame";
import { MapResizeHandler } from "~/features/flight/components/Map/Element/MapResizeHandler";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import { TerminalPolygons } from "~/features/flight/components/Map/Element/TerminalPolygons";
import type { Gate } from "~/features/gate";
import type { ParkingPosition } from "~/features/parking-position";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import type { Runway } from "~/features/runway";
import type { Terminal } from "~/features/terminal";
import { escapeHtml } from "~/shared/lib/escapeHtml";

type Props = {
  airport: Airport;
  parkingPositions: ParkingPosition[];
  runways: Runway[];
  terminals: Terminal[];
  gates: Gate[];
  selectedId: string | null;
  focusId: string | null;
  hiddenOnPhone: boolean;
  onPick: (parkingPositionId: string) => void;
};

const STAND_ZOOM = 17;
const STANDS_FROM_ZOOM = 14;
const NO_STANDS_EXTENT_M = 4000;
const NO_RUNWAYS: string[] = [];
const CONTROL =
  "flex size-8 cursor-pointer items-center justify-center text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:text-gray-200 dark:hover:bg-gray-800";

function standPosition(stand: ParkingPosition | undefined): L.LatLngTuple | null {
  return stand?.coordinates ? [stand.coordinates.latitude, stand.coordinates.longitude] : null;
}

type PickedStandProps = {
  name: string;
  position: L.LatLngTuple;
};

function PickedStand({ name, position }: PickedStandProps) {
  const icon = useMemo(
    () =>
      L.divIcon({
        html: `<span class="chart-picked-stand">${escapeHtml(standName(name))}</span>`,
        className: "map-marker",
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    [name],
  );

  return <Marker position={position} icon={icon} interactive={false} keyboard={false} alt={`Picked stand ${name}`} />;
}

export function StandPickerMap({
  airport,
  parkingPositions,
  runways,
  terminals,
  gates,
  selectedId,
  focusId,
  hiddenOnPhone,
  onPick,
}: Props) {
  const [map, setMap] = useState<L.Map | null>(null);
  const records = useMemo(
    () => ({ runways, terminals, parkingPositions, gates }),
    [runways, terminals, parkingPositions, gates],
  );
  const chart = useAirportMap(airport.id, records);
  const { closures } = useReportedClosures(airport.id);
  const closed = useClosedGround(chart, runways, closures);
  const bounds = useMemo(() => {
    const placed = parkingPositions.map(standPosition).filter((position) => position !== null);
    return placed.length === 0
      ? L.latLng(airport.location.latitude, airport.location.longitude).toBounds(NO_STANDS_EXTENT_M)
      : L.latLngBounds(placed);
  }, [airport, parkingPositions]);
  const focus = standPosition(parkingPositions.find(({ id }) => id === focusId));
  const picked = chart?.standNames.find(({ id }) => id === selectedId) ?? null;

  return (
    <div
      className={twMerge(
        "airport-chart relative isolate h-64 min-w-0 overflow-hidden rounded-xl border border-gray-200 md:col-start-2 md:row-span-2 md:row-start-1 md:h-auto md:min-h-136 dark:border-gray-800",
        hiddenOnPhone && "max-md:hidden",
      )}
    >
      <MapContainer
        ref={setMap}
        bounds={bounds}
        zoomSnap={0}
        zoomControl={false}
        attributionControl={false}
        className="z-0 h-full w-full"
      >
        <MapTileLayer />
        <MapWorldConstraint />
        <ChartMovement />
        <ChartSheets>
          <AirportShapePolygon airport={airport} />
          {chart !== null && (
            <AirportChart
              airport={airport}
              map={chart}
              runways={runways}
              bounds={bounds}
              arrivalRunwayId={null}
              ownStandId={selectedId}
              showsRunways={true}
              showsTerminals={true}
              showsStands={true}
              showsGates={false}
              onSelectStand={onPick}
              closed={closed}
              namesFromZoom={STANDS_FROM_ZOOM}
            />
          )}
          <AirportPaneLayer pane={TERMINALS_PANE}>
            <TerminalPolygons terminals={terminals} />
          </AirportPaneLayer>
          <AirportPaneLayer pane={RUNWAYS_PANE}>
            <ChartRunways
              runways={runways}
              closedRunwayIds={closed.runwayIds}
              confirmedRunwayIds={NO_RUNWAYS}
              flightRunwayIds={NO_RUNWAYS}
              inUseRunwayIds={NO_RUNWAYS}
            />
          </AirportPaneLayer>
          <AirportPaneLayer pane={YOUR_STAND_PANE}>
            {picked !== null && <PickedStand name={picked.name} position={picked.position} />}
          </AirportPaneLayer>
        </ChartSheets>
        <MapFrame bounds={bounds} focus={focus} focusZoom={STAND_ZOOM} />
        <MapResizeHandler />
      </MapContainer>

      <div className="absolute end-3 top-3 z-10 flex flex-col divide-y divide-gray-200 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-900">
        <button type="button" aria-label="Zoom in" className={CONTROL} onClick={() => map?.zoomIn()}>
          <LuPlus aria-hidden className="size-4" />
        </button>
        <button type="button" aria-label="Zoom out" className={CONTROL} onClick={() => map?.zoomOut()}>
          <LuMinus aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}
