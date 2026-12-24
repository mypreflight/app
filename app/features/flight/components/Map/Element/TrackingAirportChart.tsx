import L from "leaflet";
import { useEffect, useMemo } from "react";
import { useMap } from "react-leaflet";
import type { Airport } from "~/features/airport";
import { ClosedGroundPopup } from "~/features/airport/components/Briefing/ClosedGroundPopup";
import { useAirportRecords } from "~/features/airport/hooks/useAirportRecords";
import { usePickedGround } from "~/features/airport/hooks/usePickedGround";
import { useReportedClosures } from "~/features/airport/hooks/useReportedClosures";
import { AirportChart } from "~/features/airport-map/components/AirportChart";
import { ChartRunways } from "~/features/airport-map/components/ChartRunways";
import { ChartSheets } from "~/features/airport-map/components/ChartSheets";
import { OUTLINE_EDGE_PANE } from "~/features/airport-map/components/chartPanes";
import { useAirportMap } from "~/features/airport-map/hooks/useAirportMap";
import { useClosedGround } from "~/features/airport-map/hooks/useClosedGround";
import type { AirportMap, AirportRecords } from "~/features/airport-map/model/airportMap.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { AirportShapePolygon } from "~/features/flight/components/Map/Element/AirportShapePolygon";
import { RUNWAYS_PANE, TERMINALS_PANE, YOUR_STAND_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { TerminalPolygons } from "~/features/flight/components/Map/Element/TerminalPolygons";
import { YourStandMarker } from "~/features/flight/components/Map/Element/YourStandMarker";
import { useDrawWhileDragging } from "~/features/flight/hooks/useDrawWhileDragging";
import {
  assignedRunwayIds,
  flightRunwaysAt,
  flightStandsAt,
} from "~/features/flight/model/calculation/pinnedAirports.calculation";
import type { Flight } from "~/features/flight/model/flight.model";

type Props = {
  airport: Airport;
  flight: Flight;
  onDrawn: (airportId: string | null) => void;
};

type DrawnChartProps = {
  airport: Airport;
  flight: Flight;
  records: AirportRecords;
  chart: AirportMap;
};

const NO_IDS: string[] = [];
const NO_LOCATION_EXTENT_METERS = 4000;
const ignoreStand = () => undefined;

function chartBounds({ shape, location }: Airport): L.LatLngBounds {
  return shape === null || shape === undefined || shape.length === 0
    ? L.latLng(location.latitude, location.longitude).toBounds(NO_LOCATION_EXTENT_METERS)
    : L.latLngBounds(shape.map(({ latitude, longitude }) => [latitude, longitude]));
}

function DrawnChart({ airport, flight, records, chart }: DrawnChartProps) {
  const { runways, terminals } = records;
  const bounds = useMemo(() => chartBounds(airport), [airport]);
  const flightRunways = flightRunwaysAt(flight, airport.id);
  const assigned = flightStandsAt(flight, airport.id)[0] ?? null;
  const stand = chart.stands.find(({ id }) => id === assigned?.parkingPositionId) ?? null;
  const { closures } = useReportedClosures(airport.id);
  const closed = useClosedGround(chart, runways, closures);
  const ground = usePickedGround(closures);
  useDrawWhileDragging();

  return (
    <ChartSheets takesBasePaths={false}>
      <AirportChart
        airport={airport}
        map={chart}
        runways={runways}
        bounds={bounds}
        arrivalRunwayId={flightRunways.find(({ end }) => end === "arrival")?.runwayId ?? null}
        ownStandId={stand?.id ?? null}
        showsRunways={true}
        showsTerminals={true}
        showsStands={true}
        showsGates={false}
        onSelectStand={ignoreStand}
        closed={closed}
        selectedTaxiway={ground.taxiway}
        onSelectTaxiway={ground.pickTaxiway}
      />
      <AirportPaneLayer pane={OUTLINE_EDGE_PANE}>
        <AirportShapePolygon airport={airport} />
      </AirportPaneLayer>
      <AirportPaneLayer pane={TERMINALS_PANE}>
        <TerminalPolygons terminals={terminals} />
      </AirportPaneLayer>
      <AirportPaneLayer pane={RUNWAYS_PANE}>
        <ChartRunways
          runways={runways}
          closedRunwayIds={closed.runwayIds}
          confirmedRunwayIds={NO_IDS}
          flightRunwayIds={assignedRunwayIds(flightRunways)}
          inUseRunwayIds={NO_IDS}
          selectedRunwayId={ground.runwayId}
          onSelectClosed={ground.pickRunway}
        />
      </AirportPaneLayer>
      <AirportPaneLayer pane={YOUR_STAND_PANE}>
        {stand !== null && assigned !== null && <YourStandMarker stand={stand} end={assigned.end} />}
      </AirportPaneLayer>
      <ClosedGroundPopup picked={ground.picked} closures={closures} onClose={ground.drop} />
    </ChartSheets>
  );
}

type LoadedChartProps = Props & {
  records: AirportRecords;
};

function LoadedChart({ airport, flight, records, onDrawn }: LoadedChartProps) {
  const chart = useAirportMap(airport.id, records, true);
  const isDrawn = chart !== null;

  useEffect(() => {
    onDrawn(isDrawn ? airport.id : null);
    return () => onDrawn(null);
  }, [isDrawn, airport.id, onDrawn]);

  return chart === null ? null : <DrawnChart airport={airport} flight={flight} records={records} chart={chart} />;
}

export function TrackingAirportChart({ airport, flight, onDrawn }: Props) {
  const map = useMap();
  const records = useAirportRecords(airport.id);

  useEffect(() => {
    const container = map.getContainer();
    container.classList.add("airport-chart", "airport-chart--under-track");
    return () => container.classList.remove("airport-chart", "airport-chart--under-track");
  }, [map]);

  return records === null ? null : (
    <LoadedChart airport={airport} flight={flight} records={records} onDrawn={onDrawn} />
  );
}
