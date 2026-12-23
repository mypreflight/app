import type L from "leaflet";
import { useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { APRONS_PANE, GROUND_PANE, OUTLINE_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { PrecisePolygon, PrecisePolyline } from "~/features/flight/components/Map/Element/PrecisePolyline";
import type { Runway } from "~/features/runway";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  outline: L.LatLngTuple[];
  pavement: L.LatLngTuple[][];
  runways: Runway[];
  aprons: L.LatLngTuple[][];
};

const SHOULDER_M = 14;
const BAND_M = 8;
const MAX_BAND_PX = 6;
const EDGE_M = 2.4;
const MAX_EDGE_PX = 1.6;

export function AirportGround({ outline, pavement, runways, aprons }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const scale = metersPerPixel(map.getCenter().lat, zoom);
  const weight = (SHOULDER_M * 2) / scale;

  return (
    <>
      <AirportPaneLayer pane={OUTLINE_PANE}>
        <PrecisePolygon positions={outline} className="tw-ground" interactive={false} stroke={false} />
      </AirportPaneLayer>
      <AirportPaneLayer pane={GROUND_PANE}>
        <PrecisePolygon positions={pavement} className="tw-shoulder" interactive={false} pathOptions={{ weight }} />
        {computeRunwayRibbons(runways).map(({ key, polygon }) => (
          <PrecisePolygon
            key={key}
            positions={polygon}
            className="tw-shoulder"
            interactive={false}
            pathOptions={{ weight }}
          />
        ))}
      </AirportPaneLayer>
      <AirportPaneLayer pane={APRONS_PANE}>
        <PrecisePolyline
          positions={aprons}
          className="tw-apron-band"
          fill={false}
          interactive={false}
          pathOptions={{ weight: 2 * Math.min(MAX_BAND_PX, BAND_M / scale) }}
        />
        <PrecisePolyline
          positions={aprons}
          className="tw-apron-edge"
          fill={false}
          interactive={false}
          pathOptions={{ weight: 2 * Math.min(MAX_EDGE_PX, EDGE_M / scale) }}
        />
        {aprons.map((apron) => (
          <PrecisePolygon
            key={apron[0].join()}
            positions={apron}
            className="tw-apron"
            interactive={false}
            stroke={false}
          />
        ))}
      </AirportPaneLayer>
    </>
  );
}
