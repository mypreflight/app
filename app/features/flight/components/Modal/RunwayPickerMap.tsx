import L from "leaflet";
import { useMemo, useState } from "react";
import { LuMinus, LuPlus } from "react-icons/lu";
import { MapContainer } from "react-leaflet";
import type { Airport } from "~/features/airport";
import type { AtisEnd, RunwaysInUse } from "~/features/airport/model/atis.model";
import type { ReportedClosure } from "~/features/airport/model/closure.model";
import { AirportChart } from "~/features/airport-map/components/AirportChart";
import { ChartMovement } from "~/features/airport-map/components/ChartMovement";
import { ChartRunways } from "~/features/airport-map/components/ChartRunways";
import { ChartSheets } from "~/features/airport-map/components/ChartSheets";
import { useAirportMap } from "~/features/airport-map/hooks/useAirportMap";
import { useClosedGround } from "~/features/airport-map/hooks/useClosedGround";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { AirportShapePolygon } from "~/features/flight/components/Map/Element/AirportShapePolygon";
import { RUNWAYS_PANE, TERMINALS_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { MapFrame } from "~/features/flight/components/Map/Element/MapFrame";
import { MapResizeHandler } from "~/features/flight/components/Map/Element/MapResizeHandler";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import { RunwayStatusLayer } from "~/features/flight/components/Map/Element/RunwayStatusLayer";
import { TerminalPolygons } from "~/features/flight/components/Map/Element/TerminalPolygons";
import type { Runway } from "~/features/runway";
import { computeRunwayLines } from "~/features/runway/model/calculation/runwayPairs.calculation";
import type { Terminal } from "~/features/terminal";

type Props = {
  airport: Airport;
  use: AtisEnd;
  runways: Runway[];
  terminals: Terminal[];
  selectedId: string | null;
  closures: ReportedClosure[];
  onPick: (runwayId: string) => void;
};

const RUNWAY_ZOOM = 15;
const NO_RUNWAYS_EXTENT_M = 4000;
const NO_RUNWAYS: string[] = [];
const NO_RUNWAYS_IN_USE: RunwaysInUse = { arrival: [], departure: [] };
const ignoreStand = () => undefined;
const CONTROL =
  "flex size-8 cursor-pointer items-center justify-center text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:text-gray-200 dark:hover:bg-gray-800";

export function RunwayPickerMap({ airport, use, runways, terminals, selectedId, closures, onPick }: Props) {
  const [map, setMap] = useState<L.Map | null>(null);
  const records = useMemo(() => ({ runways, terminals, parkingPositions: [], gates: [] }), [runways, terminals]);
  const chart = useAirportMap(airport.id, records);
  const closed = useClosedGround(chart, runways, closures);
  const bounds = useMemo(() => {
    const ends = computeRunwayLines(runways).flatMap(({ positions }) => positions);
    return ends.length === 0
      ? L.latLng(airport.location.latitude, airport.location.longitude).toBounds(NO_RUNWAYS_EXTENT_M)
      : L.latLngBounds(ends);
  }, [airport, runways]);
  const picked = selectedId === null ? NO_RUNWAYS : [selectedId];

  return (
    <div className="airport-chart relative isolate order-first h-64 min-w-0 overflow-hidden rounded-xl border border-gray-200 md:order-none md:h-auto md:min-h-136 dark:border-gray-800">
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
        {chart !== null && (
          <ChartSheets>
            <AirportShapePolygon airport={airport} />
            <AirportChart
              airport={airport}
              map={chart}
              runways={runways}
              bounds={bounds}
              arrivalRunwayId={use === "arrival" ? selectedId : null}
              ownStandId={null}
              showsRunways={true}
              showsTerminals={true}
              showsStands={false}
              showsGates={false}
              onSelectStand={ignoreStand}
              closed={closed}
            />
            <AirportPaneLayer pane={TERMINALS_PANE}>
              <TerminalPolygons terminals={terminals} />
            </AirportPaneLayer>
            <AirportPaneLayer pane={RUNWAYS_PANE}>
              <ChartRunways
                runways={runways}
                closedRunwayIds={closed.runwayIds}
                confirmedRunwayIds={NO_RUNWAYS}
                flightRunwayIds={picked}
                inUseRunwayIds={NO_RUNWAYS}
              />
            </AirportPaneLayer>
            <RunwayStatusLayer
              runways={runways}
              runwaysInUse={NO_RUNWAYS_IN_USE}
              closedRunwayIds={closed.runwayIds}
              atis="not-read"
              flightRunwayIds={picked}
              paintsNumbers
              pickedRunwayId={selectedId}
              onSelectRunway={({ id }) => onPick(id)}
            />
          </ChartSheets>
        )}
        <MapFrame bounds={bounds} focus={null} focusZoom={RUNWAY_ZOOM} />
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
