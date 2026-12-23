import { useMemo, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { STOPWAYS_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { PrecisePolygon, PrecisePolyline } from "~/features/flight/components/Map/Element/PrecisePolyline";
import { stopwayShape } from "~/features/runway/model/calculation/stopways.calculation";
import type { Stopway } from "~/features/runway/model/stopway.model";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  stopways: Stopway[];
};

const CHEVRONS_FROM_ZOOM = 15;
const CHEVRON_WIDTH_M = 1;

export function Stopways({ stopways }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const shapes = useMemo(() => stopways.map(stopwayShape), [stopways]);
  const chevrons = useMemo(() => shapes.flatMap((shape) => shape.chevrons), [shapes]);
  const scale = metersPerPixel(map.getCenter().lat, zoom);

  return (
    <AirportPaneLayer pane={STOPWAYS_PANE}>
      {shapes.map(({ id, polygon }) => (
        <PrecisePolygon key={id} positions={polygon} className="rw-stopway" interactive={false} weight={1} />
      ))}
      {zoom >= CHEVRONS_FROM_ZOOM && (
        <PrecisePolyline
          positions={chevrons}
          className="rw-stopway-chevron"
          fill={false}
          interactive={false}
          pathOptions={{ weight: Math.max(1, CHEVRON_WIDTH_M / scale) }}
        />
      )}
    </AirportPaneLayer>
  );
}
