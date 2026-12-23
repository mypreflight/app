import L from "leaflet";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import { MapContainer, useMap } from "react-leaflet";
import { twMerge } from "tailwind-merge";
import type { Airport } from "~/features/airport/model/airport.model";
import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import { MapTopBar } from "~/features/flight/components/Map/Box/Overlay/MapTopBar";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { AirportShapePolygon } from "~/features/flight/components/Map/Element/AirportShapePolygon";
import { RUNWAYS_PANE, STANDS_PANE, TERMINALS_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { GateMarkers } from "~/features/flight/components/Map/Element/GateMarkers";
import { MapResizeHandler } from "~/features/flight/components/Map/Element/MapResizeHandler";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapWheelZoom } from "~/features/flight/components/Map/Element/MapWheelZoom";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import { ParkingPositionMarkers } from "~/features/flight/components/Map/Element/ParkingPositionMarkers";
import { RunwayLines } from "~/features/flight/components/Map/Element/RunwayLines";
import { RunwayStatusLayer } from "~/features/flight/components/Map/Element/RunwayStatusLayer";
import { TerminalPolygons } from "~/features/flight/components/Map/Element/TerminalPolygons";
import type { Gate } from "~/features/gate";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import { computeRunwayLines } from "~/features/runway/model/calculation/runwayPairs.calculation";
import type { Terminal } from "~/features/terminal";
import { useMapMaximize } from "~/shared/hooks/useMapMaximize";
import { TransparentContainer } from "~/shared/ui/Layout/TransparentContainer";

export type AirportMapLayer = "shape" | "terminals" | "parkingPositions" | "gates" | "runways";

const ALL_LAYERS: AirportMapLayer[] = ["shape", "terminals", "parkingPositions", "gates", "runways"];

const NO_LOCATION_EXTENT_METERS = 4000;
const MIN_FIT_EXTENT_METERS = 700;

function withMinimumExtent(points: L.LatLngTuple[]): L.LatLngBounds {
  const fitted = L.latLngBounds(points);
  if (fitted.getNorthEast().distanceTo(fitted.getSouthWest()) >= MIN_FIT_EXTENT_METERS) {
    return fitted;
  }
  return fitted.getCenter().toBounds(MIN_FIT_EXTENT_METERS);
}

const NO_RUNWAYS_IN_USE: RunwaysInUse = { arrival: [], departure: [] };

type Props = {
  airport: Airport;
  runways: Runway[];
  drawnRunways?: Runway[];
  drawnTerminals?: Terminal[];
  showTerminalNames?: boolean;
  terminals: Terminal[];
  parkingPositions: ParkingPosition[];
  gates: Gate[];
  visibleLayers?: AirportMapLayer[];
  title?: string;
  children?: ReactNode;
};

export function AirportLocationMap({
  airport,
  runways,
  drawnRunways = runways,
  terminals,
  drawnTerminals = terminals,
  showTerminalNames = true,
  parkingPositions,
  gates,
  visibleLayers = ALL_LAYERS,
  title,
  children,
}: Props) {
  const shows = (layer: AirportMapLayer) => visibleLayers.includes(layer);
  const { isMaximized, toggle, containerRef, containerClassName } = useMapMaximize();

  const bounds = useMemo(() => {
    const points: L.LatLngTuple[] = [];

    if (visibleLayers.includes("runways")) {
      for (const line of computeRunwayLines(runways)) {
        points.push(...line.positions);
      }
    }
    if (visibleLayers.includes("terminals")) {
      for (const t of terminals) {
        if (!t.shape) continue;
        for (const p of t.shape) {
          points.push([p.latitude, p.longitude]);
        }
      }
    }
    if (visibleLayers.includes("parkingPositions")) {
      for (const p of parkingPositions) {
        if (!p.coordinates) continue;
        points.push([p.coordinates.latitude, p.coordinates.longitude]);
      }
    }
    if (visibleLayers.includes("gates")) {
      for (const g of gates) {
        if (!g.coordinates) continue;
        points.push([g.coordinates.latitude, g.coordinates.longitude]);
      }
    }

    if (points.length === 0 && visibleLayers.includes("shape") && airport.shape) {
      for (const p of airport.shape) {
        points.push([p.latitude, p.longitude]);
      }
    }
    if (points.length === 0) {
      return L.latLng(airport.location.latitude, airport.location.longitude).toBounds(NO_LOCATION_EXTENT_METERS);
    }
    return withMinimumExtent(points);
  }, [
    visibleLayers,
    runways,
    airport.shape,
    airport.location.latitude,
    airport.location.longitude,
    terminals,
    parkingPositions,
    gates,
  ]);

  return (
    <TransparentContainer className="h-full shadow-none">
      <div ref={containerRef} className={twMerge("relative h-full min-h-72 w-full", containerClassName)}>
        <MapContainer
          bounds={bounds}
          boundsOptions={{ padding: [40, 40] }}
          scrollWheelZoom={true}
          zoomSnap={0}
          className="h-full w-full z-0"
          zoomControl={false}
          attributionControl={false}
        >
          <FlyToBounds bounds={bounds} />
          <MapTileLayer />
          <MapWheelZoom redraw="on-rest" />
          <MapWorldConstraint />
          {shows("shape") && <AirportShapePolygon airport={airport} />}
          {children}
          <AirportPaneLayer pane={TERMINALS_PANE}>
            {shows("terminals") && <TerminalPolygons terminals={drawnTerminals} showLabels={showTerminalNames} />}
          </AirportPaneLayer>
          <AirportPaneLayer pane={STANDS_PANE}>
            {shows("parkingPositions") && <ParkingPositionMarkers parkingPositions={parkingPositions} />}
            {shows("gates") && <GateMarkers gates={gates} />}
          </AirportPaneLayer>
          {shows("runways") && (
            <AirportPaneLayer pane={RUNWAYS_PANE}>
              <RunwayLines runways={drawnRunways} />
            </AirportPaneLayer>
          )}
          {shows("runways") && (
            <RunwayStatusLayer
              runways={drawnRunways}
              runwaysInUse={NO_RUNWAYS_IN_USE}
              closedRunwayIds={[]}
              atis="not-read"
            />
          )}
          <MapResizeHandler />
        </MapContainer>

        <MapTopBar isMaximized={isMaximized} onToggleMaximize={toggle}>
          {title ? (
            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</span>
          ) : (
            <span className="font-mono text-sm font-bold text-gray-900 dark:text-gray-100">
              {airport.icaoCode} · {airport.iataCode}
            </span>
          )}
        </MapTopBar>
      </div>
    </TransparentContainer>
  );
}

type FlyToBoundsProps = {
  bounds: L.LatLngBounds;
};

function FlyToBounds({ bounds }: FlyToBoundsProps) {
  const map = useMap();
  const isFirstFit = useRef(true);

  useEffect(() => {
    if (isFirstFit.current) {
      isFirstFit.current = false;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      map.fitBounds(bounds, { padding: [40, 40] });
    } else {
      map.flyToBounds(bounds, { padding: [40, 40], duration: 1.1 });
    }
  }, [bounds, map]);

  return null;
}
