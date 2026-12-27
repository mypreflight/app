import L from "leaflet";
import { type ReactNode, useMemo, useState } from "react";
import ReactDOMServer from "react-dom/server";
import { Marker, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { AIRCRAFT_ICON_PX, AircraftIcon } from "~/features/flight/components/Map/Element/AircraftIcon";
import { RUNWAY_ZOOM_THRESHOLD } from "~/features/flight/components/Map/Element/zoomThresholds";
import { calculateLastBearing } from "~/features/flight/model/calculation/smooth.calculation";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import { shiftPoint, WORLD_COPIES } from "~/shared/lib/worldCopies";
import type { Position } from "~/shared/models/geo";

type MapAircraftMarkerProps = {
  path: FlightPathElement[];
  label?: ReactNode;
};

export function MapAircraftMarker({ path, label }: MapAircraftMarkerProps) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  const lastPoint = path[path.length - 1];

  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
  });

  const bearing = useMemo(() => {
    if (lastPoint?.track !== undefined) {
      return lastPoint.track;
    }
    const positions: Position[] = path.map((p) => [p.latitude, p.longitude]);
    return calculateLastBearing(positions);
  }, [lastPoint, path]);

  const planeIcon = useMemo(
    () =>
      new L.DivIcon({
        html: ReactDOMServer.renderToString(<AircraftIcon bearing={bearing} />),
        className: "",
        iconSize: [AIRCRAFT_ICON_PX, AIRCRAFT_ICON_PX],
        iconAnchor: [AIRCRAFT_ICON_PX / 2, AIRCRAFT_ICON_PX / 2],
      }),
    [bearing],
  );

  if (!lastPoint) {
    return null;
  }

  return (
    <>
      {WORLD_COPIES.map((offset) => (
        <Marker
          key={offset}
          position={shiftPoint([lastPoint.latitude, lastPoint.longitude], offset)}
          icon={planeIcon}
          zIndexOffset={10000}
        >
          {label && zoom < RUNWAY_ZOOM_THRESHOLD && (
            <Tooltip permanent direction="right" offset={[28, 0]} opacity={1} className="map-aircraft-label">
              {label}
            </Tooltip>
          )}
        </Marker>
      ))}
    </>
  );
}
