import { useMemo, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import type { ConstructionKind, ConstructionSite } from "~/features/airport/model/constructionSite.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { CONSTRUCTION_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { PrecisePolygon, PrecisePolyline } from "~/features/flight/components/Map/Element/PrecisePolyline";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  sites: ConstructionSite[];
};

const TAXIWAY_WIDTH_M = 23;
const MIN_TAXIWAY_WIDTH_PX = 1.5;
const EDGE_PX = 1;

export function ConstructionSites({ sites }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const { areas, buildings, taxiways } = useMemo(() => {
    const pathsOf = (wanted: ConstructionKind) => sites.filter(({ kind }) => kind === wanted).map(({ path }) => path);
    return { areas: pathsOf("area"), buildings: pathsOf("building"), taxiways: pathsOf("taxiway") };
  }, [sites]);
  const width = Math.max(MIN_TAXIWAY_WIDTH_PX, TAXIWAY_WIDTH_M / metersPerPixel(map.getCenter().lat, zoom));

  return (
    <AirportPaneLayer pane={CONSTRUCTION_PANE}>
      <PrecisePolygon positions={areas} className="map-construction" interactive={false} weight={EDGE_PX} />
      <PrecisePolyline
        positions={taxiways}
        className="map-construction-edge"
        fill={false}
        interactive={false}
        pathOptions={{ weight: width + 2 * EDGE_PX, lineCap: "butt" }}
      />
      <PrecisePolyline
        positions={taxiways}
        className="map-construction-strip"
        fill={false}
        interactive={false}
        pathOptions={{ weight: width, lineCap: "butt" }}
      />
      <PrecisePolygon
        positions={buildings}
        className="map-construction map-construction--building"
        interactive={false}
        weight={EDGE_PX}
      />
    </AirportPaneLayer>
  );
}
