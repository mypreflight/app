import L from "leaflet";
import { useCallback, useEffect, useRef } from "react";
import { MapContainer } from "react-leaflet";
import { twMerge } from "tailwind-merge";
import { MapSettingsProvider } from "~/app-state/useMapSettings";
import { AdsbProvider, useAdsbData } from "~/features/adsb/hooks/useAdsbData";
import { LazyFlightGlobeMap } from "~/features/flight/components/Map/Box/LazyFlightGlobeMap";
import { AdsbStatusIndicator } from "~/features/flight/components/Map/Box/Overlay/AdsbStatusIndicator";
import { LiveTelemetry } from "~/features/flight/components/Map/Box/Overlay/LiveTelemetry";
import { MapTopBar } from "~/features/flight/components/Map/Box/Overlay/MapTopBar";
import { RouteMapFilters } from "~/features/flight/components/Map/Box/Overlay/RouteMapFilters";
import { FlightGreatCircle } from "~/features/flight/components/Map/Element/FlightGreatCircle";
import { FlightPath } from "~/features/flight/components/Map/Element/FlightPath";
import { MapAircraftMarker } from "~/features/flight/components/Map/Element/MapAircraftMarker";
import { MapAirportLabel } from "~/features/flight/components/Map/Element/MapAirportLabel";
import { MapResizeHandler } from "~/features/flight/components/Map/Element/MapResizeHandler";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapViewMemory } from "~/features/flight/components/Map/Element/MapViewMemory";
import { MapWheelZoom } from "~/features/flight/components/Map/Element/MapWheelZoom";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import { useMapProjection } from "~/features/flight/hooks/useMapProjection";
import { isAircraftAt } from "~/features/flight/model/calculation/aircraftAtAirport.calculation";
import { isInFlightStatus } from "~/features/flight/model/calculation/flight.calculation";
import { flightMapPositions } from "~/features/flight/model/calculation/flightMapBounds.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { useMapMaximize } from "~/shared/hooks/useMapMaximize";
import type { GlobeInsets } from "~/shared/lib/globeCamera";
import type { MapCameraView } from "~/shared/lib/mapCameraView";
import { TransparentContainer } from "~/shared/ui/Layout/TransparentContainer";
import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

type Props = {
  flight: Flight;
};

const TOP_BAR_HEIGHT = 41;
const TOP_BAR_INSETS: GlobeInsets = { top: TOP_BAR_HEIGHT, bottom: 0 };

export function RouteMap({ flight }: Props) {
  return (
    <AdsbProvider>
      <RouteMapContent flight={flight} />
    </AdsbProvider>
  );
}

function RouteMapContent({ flight }: Props) {
  const { setFlightId, loadFlightPath, flightPath } = useAdsbData();
  const { isMaximized, toggle, containerRef, containerClassName } = useMapMaximize();
  const [projection, setProjection] = useMapProjection("map-projection.operations-route");
  const view = useRef<MapCameraView | null>(null);
  const rememberView = useCallback((next: MapCameraView) => {
    view.current = next;
  }, []);

  const fetchPath = useCallback(async () => {
    setFlightId(flight.id);
    await loadFlightPath();
  }, [flight.id, setFlightId, loadFlightPath]);

  useEffect(() => {
    if (!isInFlightStatus(flight.status)) return;
    fetchPath().then();
  }, [fetchPath, flight.status]);

  useEffect(() => {
    if (!isInFlightStatus(flight.status)) return;
    const intervalId = setInterval(() => {
      fetchPath().then();
    }, 5000);
    return () => clearInterval(intervalId);
  }, [flight.status, fetchPath]);

  const bounds = L.latLngBounds(flightMapPositions(flight, null).boundsPoints);

  const lastPathPoint = flightPath.length > 0 ? flightPath[flightPath.length - 1] : undefined;

  return (
    <TransparentContainer className="h-full">
      <div ref={containerRef} className={twMerge("relative h-full min-h-72 w-full", containerClassName)}>
        <MapSettingsProvider>
          {projection === "globe" ? (
            <LazyFlightGlobeMap
              flight={flight}
              flightPath={flightPath}
              insets={TOP_BAR_INSETS}
              initialView={view.current}
              onViewChange={rememberView}
              withAirspace={true}
            />
          ) : (
            <MapContainer
              bounds={bounds}
              boundsOptions={{ padding: [40, 40] }}
              scrollWheelZoom={true}
              worldCopyJump={true}
              zoomSnap={0}
              className="h-full w-full z-0"
              zoomControl={false}
              attributionControl={false}
            >
              <MapTileLayer withAirspace={true} />
              <MapWorldConstraint crossAntimeridian={true} />
              <FlightGreatCircle start={flight.departureAirport} end={flight.destinationAirport} />
              <FlightPath path={flightPath} />
              <MapAirportLabel
                airport={flight.departureAirport}
                hasAircraft={isAircraftAt(flight.departureAirport, flightPath.at(-1))}
              />
              <MapAirportLabel
                airport={flight.destinationAirport}
                hasAircraft={isAircraftAt(flight.destinationAirport, flightPath.at(-1))}
              />
              {flightPath.length > 0 && <MapAircraftMarker path={flightPath} />}
              <MapResizeHandler />
              <MapWheelZoom />
              <MapViewMemory initialView={view.current} onViewChange={rememberView} topInset={TOP_BAR_HEIGHT} />
            </MapContainer>
          )}

          <MapTopBar
            isMaximized={isMaximized}
            onToggleMaximize={toggle}
            center={<LiveTelemetry point={lastPathPoint} />}
          >
            <AdsbStatusIndicator status={flight.status} isOnline={flightPath.length > 0} />
          </MapTopBar>

          <RouteMapFilters projection={projection} onProjectionChange={setProjection} />

          <MapAttribution withAirspace={true} className="right-auto left-1 max-w-[calc(100%-4.5rem)]" />
        </MapSettingsProvider>
      </div>
    </TransparentContainer>
  );
}
