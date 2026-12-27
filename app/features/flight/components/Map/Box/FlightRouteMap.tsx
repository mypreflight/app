import L, { type LatLngTuple } from "leaflet";
import { type ReactNode, useMemo, useState } from "react";
import { MapContainer } from "react-leaflet";
import { useMapSettings } from "~/app-state/useMapSettings";
import type { Airport } from "~/features/airport";
import type { Diversion } from "~/features/diversion";
import { DimmablePane } from "~/features/flight/components/Map/Element/DimmablePane";
import { DiversionRoute } from "~/features/flight/components/Map/Element/DiversionRoute";
import { FlightPath } from "~/features/flight/components/Map/Element/FlightPath";
import { GreatCirclePath } from "~/features/flight/components/Map/Element/GreatCirclePath";
import { MapAircraftMarker } from "~/features/flight/components/Map/Element/MapAircraftMarker";
import { MapAirportLabel } from "~/features/flight/components/Map/Element/MapAirportLabel";
import { MapEventsHandler } from "~/features/flight/components/Map/Element/MapEventsHandler";
import { MapFocusHandler } from "~/features/flight/components/Map/Element/MapFocusHandler";
import { MapResizeHandler } from "~/features/flight/components/Map/Element/MapResizeHandler";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapViewMemory } from "~/features/flight/components/Map/Element/MapViewMemory";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import { TrackingAirportChart } from "~/features/flight/components/Map/Element/TrackingAirportChart";
import { useAirportInView } from "~/features/flight/hooks/useAirportInView";
import type { MapType } from "~/features/flight/hooks/useMapType";
import { isAircraftAt } from "~/features/flight/model/calculation/aircraftAtAirport.calculation";
import { flightMapPositions } from "~/features/flight/model/calculation/flightMapBounds.calculation";
import { type Flight, type FlightPathElement, FlightStatus } from "~/features/flight/model/flight.model";
import { PlannedEtopsRingsLayer, PlannedRouteLayer } from "~/features/route/components/Chart/RouteOverlay";
import { usePlannedRoute } from "~/features/route/hooks/useRouteBriefing";
import { emphasisOf, hasEtopsRings, hasFiledWaypoints } from "~/shared/lib/flightData";
import type { GlobeInsets } from "~/shared/lib/globeCamera";
import { greatCirclePath } from "~/shared/lib/greatCircle";
import type { MapCameraView } from "~/shared/lib/mapCameraView";
import type { MapFocus } from "~/shared/lib/mapFocus";
import { alignLongitude } from "~/shared/lib/worldCopies";

type Props = {
  flight: Flight;
  diversion: Diversion | null;
  flightPath: FlightPathElement[];
  aircraftPath?: FlightPathElement[];
  insets: GlobeInsets;
  initialView: MapCameraView | null;
  onViewChange: (view: MapCameraView) => void;
  onFixClick: (ordinal: number) => void;
  focus: MapFocus | null;
  mapType?: MapType;
  /** Left to the page when it marks the ETOPS airports itself. */
  marksEtopsAirports?: boolean;
  openAirportId?: string | null;
  /** Left out where the flight's own airports open nothing. */
  onAirportClick?: (airportId: string) => void;
  children?: ReactNode;
};

type FlightAirportsProps = {
  flight: Flight;
  diversion: Diversion | null;
  drawsCharts: boolean;
  aircraft: FlightPathElement | undefined;
} & Pick<Props, "openAirportId" | "onAirportClick">;

function FlightAirports({
  flight,
  diversion,
  drawsCharts,
  aircraft,
  openAirportId,
  onAirportClick,
}: FlightAirportsProps) {
  const { departureAirport, destinationAirport } = flight;
  const airports: Airport[] = [departureAirport, destinationAirport, ...(diversion ? [diversion.airport] : [])];
  const inView = useAirportInView(airports, drawsCharts);
  const [drawnId, setDrawnId] = useState<string | null>(null);

  return (
    <>
      {[departureAirport, destinationAirport]
        .filter(({ id }) => id !== drawnId)
        .map((airport) => (
          <MapAirportLabel
            key={airport.id}
            airport={airport}
            hasAircraft={isAircraftAt(airport, aircraft)}
            isOpen={airport.id === openAirportId}
            onClick={onAirportClick && (() => onAirportClick(airport.id))}
          />
        ))}
      {inView !== null && (
        <TrackingAirportChart key={inView.id} airport={inView} flight={flight} onDrawn={setDrawnId} />
      )}
    </>
  );
}

export function FlightRouteMap({
  flight,
  diversion,
  flightPath,
  aircraftPath = flightPath,
  insets,
  initialView,
  onViewChange,
  onFixClick,
  focus,
  mapType = "basic",
  marksEtopsAirports = true,
  openAirportId = null,
  onAirportClick,
  children,
}: Props) {
  const topInset = insets.top;
  const plannedRoute = usePlannedRoute();
  const { mapSettings } = useMapSettings();
  const filedRoute = plannedRoute?.briefing ?? null;
  const showsRoute = hasFiledWaypoints(filedRoute) && mapSettings.routeDisplay !== "hide";
  const showsGreatCircle = mapSettings.greatCircleDisplay !== "hide";
  const showsEtopsRings = hasEtopsRings(filedRoute) && mapSettings.etopsDisplay !== "hide";
  const leafletMapOptions = {
    paddingTopLeft: [64, 40],
    paddingBottomRight: [64, insets.bottom + 8],
    duration: 1,
  } as L.FitBoundsOptions;

  const lastPathPoint = flightPath.length > 0 ? flightPath[flightPath.length - 1] : undefined;

  const isInAir = flight.status === FlightStatus.InCruise;
  const aircraft = useMemo(
    (): LatLngTuple | null =>
      isInAir && lastPathPoint !== undefined ? [lastPathPoint.latitude, lastPathPoint.longitude] : null,
    [isInAir, lastPathPoint],
  );

  const { departurePosition, destinationPosition, boundsPoints } = flightMapPositions(flight, diversion);
  const routePoints = greatCirclePath(
    (showsRoute ? (filedRoute?.route.fixes ?? []) : []).map((fix): LatLngTuple => [fix.latitude, fix.longitude]),
  );
  const aircraftPoints = lastPathPoint
    ? [alignLongitude([lastPathPoint.latitude, lastPathPoint.longitude], departurePosition[1])]
    : [];
  const mapBounds = L.latLngBounds([...boundsPoints, ...routePoints, ...aircraftPoints]);

  return (
    <MapContainer
      bounds={mapBounds}
      boundsOptions={{ padding: [80, 80] }}
      scrollWheelZoom={true}
      worldCopyJump={true}
      zoomSnap={0}
      className="h-full w-full z-0"
      zoomControl={false}
      attributionControl={false}
    >
      <MapTileLayer withAirspace={true} />
      <MapWorldConstraint crossAntimeridian={true} />

      {showsGreatCircle && (
        <GreatCirclePath
          start={flight.departureAirport}
          end={flight.destinationAirport}
          emphasis={emphasisOf(mapSettings.greatCircleDisplay)}
        />
      )}
      {showsRoute && (
        <DimmablePane name="planned-route" emphasis={emphasisOf(mapSettings.routeDisplay)}>
          <PlannedRouteLayer state={plannedRoute} showRings={false} onSelect={onFixClick} aircraft={aircraft} />
        </DimmablePane>
      )}
      {showsEtopsRings && (
        <DimmablePane name="etops-rings" emphasis={emphasisOf(mapSettings.etopsDisplay)}>
          <PlannedEtopsRingsLayer state={plannedRoute} marksAirports={marksEtopsAirports} />
        </DimmablePane>
      )}
      <DiversionRoute
        origin={flight.departureAirport}
        diversion={diversion}
        hasAircraft={diversion !== null && isAircraftAt(diversion.airport, aircraftPath.at(-1))}
        isOpen={diversion !== null && diversion.airport.id === openAirportId}
        onClick={diversion === null ? undefined : onAirportClick && (() => onAirportClick(diversion.airport.id))}
      />
      <FlightPath path={flightPath} />

      <FlightAirports
        flight={flight}
        diversion={diversion}
        drawsCharts={mapType === "professional"}
        aircraft={aircraftPath.at(-1)}
        openAirportId={openAirportId}
        onAirportClick={onAirportClick}
      />

      {aircraftPath.length > 0 && <MapAircraftMarker path={aircraftPath} />}

      <MapViewMemory initialView={initialView} onViewChange={onViewChange} topInset={topInset} />

      <MapEventsHandler
        bounds={mapBounds}
        initialZoom={initialView?.zoom ?? null}
        options={leafletMapOptions}
        topInset={topInset}
        aircraftPosition={lastPathPoint}
        departurePosition={departurePosition}
        destinationPosition={destinationPosition}
        redraw={mapType === "professional" ? "on-rest" : "every-frame"}
      />

      <MapFocusHandler focus={focus} />

      <MapResizeHandler />

      {children}
    </MapContainer>
  );
}
