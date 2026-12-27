import { type FitBoundsOptions, latLngBounds } from "leaflet";
import { useCallback, useRef } from "react";
import { MapContainer } from "react-leaflet";
import { useMapSettings } from "~/app-state/useMapSettings";
import { LazyFlightGlobeMap } from "~/features/flight/components/Map/Box/LazyFlightGlobeMap";
import { RouteMapFilters } from "~/features/flight/components/Map/Box/Overlay/RouteMapFilters";
import { AircraftIdentityLabel } from "~/features/flight/components/Map/Element/AircraftIdentityLabel";
import { FlightPath } from "~/features/flight/components/Map/Element/FlightPath";
import { GreatCirclePath } from "~/features/flight/components/Map/Element/GreatCirclePath";
import { MapAircraftMarker } from "~/features/flight/components/Map/Element/MapAircraftMarker";
import { MapAirportLabel } from "~/features/flight/components/Map/Element/MapAirportLabel";
import { MapEventsHandler } from "~/features/flight/components/Map/Element/MapEventsHandler";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapViewMemory } from "~/features/flight/components/Map/Element/MapViewMemory";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import { FlightSummaryCard } from "~/features/flight/components/Map/FullScreen/FlightSummaryCard";
import { useMapProjection } from "~/features/flight/hooks/useMapProjection";
import { isAircraftAt } from "~/features/flight/model/calculation/aircraftAtAirport.calculation";
import { flightMapPositions } from "~/features/flight/model/calculation/flightMapBounds.calculation";
import type { Flight, FlightPathElement } from "~/features/flight/model/flight.model";
import { emphasisOf } from "~/shared/lib/flightData";
import type { GlobeInsets } from "~/shared/lib/globeCamera";
import type { MapCameraView } from "~/shared/lib/mapCameraView";

const NO_INSETS: GlobeInsets = { top: 0, bottom: 0 };

type Props = {
  flight: Flight;
  path: FlightPathElement[];
};

export function FullScreenMap({ flight, path }: Props) {
  const mapOptions = {
    padding: [100, 100],
    duration: 1,
  } as FitBoundsOptions;

  const lastPosition = path[path.length - 1];
  const { mapSettings } = useMapSettings();
  const [projection, setProjection] = useMapProjection("map-projection.public-flight");
  const view = useRef<MapCameraView | null>(null);
  const rememberView = useCallback((next: MapCameraView) => {
    view.current = next;
  }, []);

  const { departurePosition, destinationPosition, boundsPoints } = flightMapPositions(flight, null);
  const mapBounds = latLngBounds(boundsPoints);

  return (
    <div className="absolute inset-0 overflow-hidden">
      {projection === "globe" ? (
        <div className="absolute inset-0 z-10">
          <LazyFlightGlobeMap
            flight={flight}
            flightPath={path}
            insets={NO_INSETS}
            initialView={view.current}
            onViewChange={rememberView}
            aircraftLabel={<AircraftIdentityLabel flight={flight} />}
            withAirspace={true}
          />
        </div>
      ) : (
        <MapContainer
          bounds={mapBounds}
          boundsOptions={{ padding: [100, 100] }}
          scrollWheelZoom={true}
          worldCopyJump={true}
          zoomSnap={0}
          className="bg-gray-800 size-full z-10"
          zoomControl={false}
          attributionControl={false}
        >
          <MapTileLayer withAirspace={true} />
          <MapWorldConstraint crossAntimeridian={true} />
          {mapSettings.greatCircleDisplay !== "hide" && (
            <GreatCirclePath
              start={flight.departureAirport}
              end={flight.destinationAirport}
              emphasis={emphasisOf(mapSettings.greatCircleDisplay)}
            />
          )}
          <FlightPath path={path} />

          {path.length > 0 && <MapAircraftMarker path={path} label={<AircraftIdentityLabel flight={flight} />} />}

          <MapAirportLabel
            airport={flight.departureAirport}
            hasAircraft={isAircraftAt(flight.departureAirport, path.at(-1))}
          />
          <MapAirportLabel
            airport={flight.destinationAirport}
            hasAircraft={isAircraftAt(flight.destinationAirport, path.at(-1))}
          />

          <MapEventsHandler
            bounds={mapBounds}
            options={mapOptions}
            aircraftPosition={lastPosition}
            departurePosition={departurePosition}
            destinationPosition={destinationPosition}
            initialZoom={view.current?.zoom ?? null}
          />
          <MapViewMemory initialView={view.current} onViewChange={rememberView} />
        </MapContainer>
      )}
      <RouteMapFilters
        className="absolute end-4 top-16 z-20"
        projection={projection}
        onProjectionChange={setProjection}
      />
      <FlightSummaryCard flight={flight} path={path} />
    </div>
  );
}
