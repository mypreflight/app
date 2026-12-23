import { useMemo, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { DISUSED_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { PrecisePolyline } from "~/features/flight/components/Map/Element/PrecisePolyline";
import { disusedCrosses } from "~/features/taxiway/model/calculation/taxiwayMarks.calculation";
import type { Taxiway } from "~/features/taxiway/model/taxiway.model";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  taxiways: Taxiway[];
};

const WIDTH_M = 23;
const MIN_WIDTH_PX = 1.5;
const CROSS_WIDTH_M = 1;
const CROSSES_FROM_ZOOM = 15;

export function DisusedTaxiways({ taxiways }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const scale = metersPerPixel(map.getCenter().lat, zoom);
  const paths = useMemo(() => taxiways.map(({ path }) => path), [taxiways]);
  const crosses = useMemo(
    () => (zoom >= CROSSES_FROM_ZOOM ? disusedCrosses(taxiways, scale) : []),
    [taxiways, zoom, scale],
  );

  return (
    <AirportPaneLayer pane={DISUSED_PANE}>
      <PrecisePolyline
        positions={paths}
        className="tw-disused"
        fill={false}
        interactive={false}
        pathOptions={{ weight: Math.max(MIN_WIDTH_PX, WIDTH_M / scale), lineCap: "butt" }}
      />
      <PrecisePolyline
        positions={crosses}
        className="tw-disused-cross"
        fill={false}
        interactive={false}
        pathOptions={{ weight: Math.max(1, CROSS_WIDTH_M / scale) }}
      />
    </AirportPaneLayer>
  );
}
