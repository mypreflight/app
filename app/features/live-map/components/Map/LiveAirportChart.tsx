import "~/shared/lib/leafletSetup";
import L, { type LatLngTuple } from "leaflet";
import type { Map as MapLibreMap } from "maplibre-gl";
import { useMemo, useState } from "react";
import { MapContainer, Marker, Polyline, useMap, useMapEvents } from "react-leaflet";
import { AirportChart } from "~/features/airport-map/components/AirportChart";
import { ChartRunways } from "~/features/airport-map/components/ChartRunways";
import { ChartSheets } from "~/features/airport-map/components/ChartSheets";
import { useViewBounds } from "~/features/airport-map/hooks/useViewBounds";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { AirportShapePolygon } from "~/features/flight/components/Map/Element/AirportShapePolygon";
import { type AirportPane, RUNWAYS_PANE, TERMINALS_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { RunwayStatusLayer } from "~/features/flight/components/Map/Element/RunwayStatusLayer";
import { TerminalPolygons } from "~/features/flight/components/Map/Element/TerminalPolygons";
import { AIRCRAFT_PATH } from "~/features/live-map/components/Map/aircraftGlyph";
import { ChartCamera } from "~/features/live-map/components/Map/ChartCamera";
import { aircraftPixels } from "~/features/live-map/model/calculation/aircraftSize.calculation";
import { isDrawn } from "~/features/live-map/model/calculation/livePhase.calculation";
import type { TrackPosition } from "~/features/live-map/model/calculation/liveTrack.calculation";
import type { ChartedAirport, LiveFlight } from "~/features/live-map/model/liveMap.model";
import { toLeafletZoom, toMapLibreZoom } from "~/shared/lib/mapCameraView";

type Props = {
  liveMap: MapLibreMap;
  charted: ChartedAirport;
  openingZoom: number;
  flights: LiveFlight[];
  selected: LiveFlight | null;
  track: TrackPosition[];
};

type AircraftProps = {
  flight: LiveFlight;
  size: number;
  isSelected: boolean;
};

type TrafficProps = Pick<Props, "flights" | "selected" | "track">;

const TRACK_PANE: AirportPane = { name: "live-track", zIndex: 640 };
const AIRCRAFT_PANE: AirportPane = { name: "live-aircraft", zIndex: 645 };
const MAX_ZOOM = 24;
const NO_IDS: string[] = [];
const NO_RUNWAYS_IN_USE = { arrival: [], departure: [] };
const ignoreStand = () => undefined;

function Aircraft({ flight, size, isSelected }: AircraftProps) {
  const { latitude, longitude, track } = flight.position;
  const heading = track ?? 0;
  const icon = useMemo(
    () =>
      L.divIcon({
        html: `<svg class="live-aircraft${isSelected ? " live-aircraft--selected" : ""}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" style="transform:rotate(${heading}deg)"><path d="${AIRCRAFT_PATH}"/></svg>`,
        className: "map-marker",
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      }),
    [size, heading, isSelected],
  );

  return (
    <Marker
      position={[latitude, longitude]}
      icon={icon}
      interactive={false}
      keyboard={false}
      zIndexOffset={isSelected ? 1000 : 0}
    />
  );
}

// The live map draws its aircraft under this map, so those over the airport are drawn again on top of it. They take no
// clicks: a click reaches the live map's own glyph underneath.
function Traffic({ flights, selected, track }: TrafficProps) {
  const map = useMap();
  const view = useViewBounds();
  const [zoom, setZoom] = useState(() => toMapLibreZoom(map.getZoom()));
  useMapEvents({ zoomend: () => setZoom(toMapLibreZoom(map.getZoom())) });
  const selectedId = selected?.id ?? null;
  const line = useMemo(() => track.map(([longitude, latitude]): LatLngTuple => [latitude, longitude]), [track]);
  const others = flights.filter(({ id }) => id !== selectedId);
  const shown = (selected === null ? others : [...others, selected]).filter(
    (flight) =>
      isDrawn(flight, zoom, selectedId) && view.contains([flight.position.latitude, flight.position.longitude]),
  );

  return (
    <>
      <AirportPaneLayer pane={TRACK_PANE}>
        {line.length > 1 && <Polyline positions={line} className="live-track" interactive={false} />}
      </AirportPaneLayer>
      <AirportPaneLayer pane={AIRCRAFT_PANE}>
        {shown.map((flight) => (
          <Aircraft
            key={flight.id}
            flight={flight}
            size={aircraftPixels(zoom, flight.id === selectedId)}
            isSelected={flight.id === selectedId}
          />
        ))}
      </AirportPaneLayer>
    </>
  );
}

type GroundProps = Pick<Props, "charted" | "openingZoom">;

function Ground({ charted, openingZoom }: GroundProps) {
  const map = useMap();
  const { airport, chart, runways, terminals, bounds } = charted;
  // The chart shows its ground in full once the whole airport fits. Beside the panel and under the card it fits further
  // out than the map alone would tell, so the bounds are widened to what the live map frames.
  const framed = useMemo(() => {
    const own = L.latLngBounds([bounds.south, bounds.west], [bounds.north, bounds.east]);
    const spare = map.getBoundsZoom(own) - toLeafletZoom(openingZoom);
    return spare <= 0 ? own : own.pad((2 ** spare - 1) / 2);
  }, [map, bounds, openingZoom]);

  return (
    <ChartSheets>
      <AirportShapePolygon airport={airport} />
      <AirportChart
        airport={airport}
        map={chart}
        runways={runways}
        bounds={framed}
        arrivalRunwayId={null}
        ownStandId={null}
        showsRunways={true}
        showsTerminals={true}
        showsStands={true}
        showsGates={true}
        onSelectStand={ignoreStand}
      />
      <AirportPaneLayer pane={TERMINALS_PANE}>
        <TerminalPolygons terminals={terminals} />
      </AirportPaneLayer>
      <AirportPaneLayer pane={RUNWAYS_PANE}>
        <ChartRunways
          runways={runways}
          closedRunwayIds={NO_IDS}
          confirmedRunwayIds={NO_IDS}
          flightRunwayIds={NO_IDS}
          inUseRunwayIds={NO_IDS}
        />
      </AirportPaneLayer>
      <RunwayStatusLayer
        runways={runways}
        runwaysInUse={NO_RUNWAYS_IN_USE}
        closedRunwayIds={NO_IDS}
        atis="not-read"
        paintsNumbers
      />
    </ChartSheets>
  );
}

// MyPreflight Map over the live map: the same drawing as everywhere else, on a see-through Leaflet map without
// controls of its own. It sits inside the live map's canvas container, so every drag and scroll reaches the live map.
export function LiveAirportChart({ liveMap, charted, openingZoom, flights, selected, track }: Props) {
  const { latitude, longitude } = charted.airport.location;

  return (
    <MapContainer
      center={[latitude, longitude]}
      zoom={toLeafletZoom(liveMap.getZoom())}
      maxZoom={MAX_ZOOM}
      zoomSnap={0}
      zoomAnimation={false}
      markerZoomAnimation={false}
      fadeAnimation={false}
      dragging={false}
      touchZoom={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      boxZoom={false}
      keyboard={false}
      zoomControl={false}
      attributionControl={false}
      className="h-full w-full"
    >
      <ChartCamera liveMap={liveMap} anchor={charted.airport.location} />
      <Ground charted={charted} openingZoom={openingZoom} />
      <Traffic flights={flights} selected={selected} track={track} />
    </MapContainer>
  );
}
