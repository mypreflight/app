import { useMemo, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { ONEWAY_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { PrecisePolygon } from "~/features/flight/components/Map/Element/PrecisePolyline";
import type { RunwayStrip } from "~/features/taxiway/model/calculation/taxiwayLabels.calculation";
import { onewayArrows } from "~/features/taxiway/model/calculation/taxiwayMarks.calculation";
import type { HoldingPoint, Taxiway, TaxiwayColor } from "~/features/taxiway/model/taxiway.model";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  taxiways: Taxiway[];
  holdingPoints: HoldingPoint[];
  runways: RunwayStrip[];
};

const ZOOM_THRESHOLD = 15;
const COLORS: TaxiwayColor[] = ["yellow", "orange", "blue", "green", "red"];

export function OnewayArrows({ taxiways, holdingPoints, runways }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const scale = metersPerPixel(map.getCenter().lat, zoom);
  const arrows = useMemo(
    () =>
      zoom < ZOOM_THRESHOLD
        ? []
        : COLORS.map((color) => ({
            color,
            rings: onewayArrows(
              taxiways.filter((taxiway) => (taxiway.color ?? "yellow") === color),
              holdingPoints,
              runways,
              scale,
            ),
          })).filter(({ rings }) => rings.length > 0),
    [taxiways, holdingPoints, runways, zoom, scale],
  );

  return (
    <AirportPaneLayer pane={ONEWAY_PANE}>
      {arrows.map(({ color, rings }) => (
        <PrecisePolygon
          key={color}
          positions={rings}
          className={`tw-oneway tw-oneway--${color}`}
          interactive={false}
          weight={1}
        />
      ))}
    </AirportPaneLayer>
  );
}
