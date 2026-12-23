import { Fragment, useMemo, useState } from "react";
import { Polygon, Polyline, useMap, useMapEvents } from "react-leaflet";
import { RunwayPaint } from "~/features/flight/components/Map/Element/RunwayPaint";
import { RUNWAY_MARKINGS_ZOOM_THRESHOLD } from "~/features/flight/components/Map/Element/zoomThresholds";
import type { Runway } from "~/features/runway";
import { computeRunwayPlate } from "~/features/runway/model/calculation/runwayMarkings.calculation";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { runwaySurfaceClass } from "~/features/runway/model/mapper/runwaySurfaceClass.mapper";
import { metersPerPixel, metersToDashArray } from "~/shared/lib/mapScale";

type Props = {
  runways: Runway[];
  closedRunwayIds?: string[];
  confirmedRunwayIds?: string[];
  flightRunwayIds?: string[];
  inUseRunwayIds?: string[];
};

const CENTERLINE_STRIPE_M = 30;
const CENTERLINE_GAP_M = 20;
const VISIBLE_MARK_DEVICE_PX = 2;

export function RunwayLines({
  runways,
  closedRunwayIds = [],
  confirmedRunwayIds = [],
  flightRunwayIds = [],
  inUseRunwayIds = [],
}: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());

  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
  });

  const plates = useMemo(
    () => computeRunwayRibbons(runways).map((ribbon) => ({ ribbon, plate: computeRunwayPlate(ribbon) })),
    [runways],
  );

  const showMarkings = zoom >= RUNWAY_MARKINGS_ZOOM_THRESHOLD;

  return (
    <>
      {plates.map(({ ribbon, plate }) => {
        const closed = ribbon.ends.some((end) => closedRunwayIds.includes(end.id));
        const surface = runwaySurfaceClass(
          closed,
          ribbon.ends.some(({ id }) => confirmedRunwayIds.includes(id)),
          ribbon.ends.some(({ id }) => flightRunwayIds.includes(id)),
          ribbon.ends.some(({ id }) => inUseRunwayIds.includes(id)),
        );
        const latitude = ribbon.centerline[0][0];
        const shows = (metres: number) =>
          (metres / metersPerPixel(latitude, zoom)) * window.devicePixelRatio >= VISIBLE_MARK_DEVICE_PX;
        const { sizes } = plate;
        const stripes = [
          ...(shows(sizes.thresholdStripeLength) ? plate.thresholdBars : []),
          ...(shows(sizes.aimingPoint) ? [...plate.touchdownBars, ...plate.aimingPoints] : []),
          ...(shows(sizes.displacedBar) ? plate.displacedBars : []),
        ];
        const chevrons = shows(sizes.thresholdStripeLength) ? plate.chevrons : [];

        return (
          <Fragment key={ribbon.key}>
            <Polygon
              positions={ribbon.polygon}
              className={"rw-casing"}
              interactive={false}
              pathOptions={{ fill: false }}
            />
            <Polygon
              key={surface}
              positions={ribbon.polygon}
              className={surface}
              interactive={false}
              pathOptions={{ stroke: false }}
            />

            {showMarkings && plate.paintedCenterline && (
              <Polyline
                positions={plate.paintedCenterline}
                className={"rw-centerline"}
                interactive={false}
                pathOptions={{
                  fill: false,
                  dashArray: metersToDashArray(latitude, zoom, CENTERLINE_STRIPE_M, CENTERLINE_GAP_M),
                }}
              />
            )}

            {stripes.length + chevrons.length > 0 && (
              <RunwayPaint
                polygon={ribbon.polygon}
                layers={[
                  { key: "chevrons", className: "rw-chevron", rings: chevrons },
                  { key: "stripes", className: "rw-marking", rings: stripes },
                ]}
              />
            )}
          </Fragment>
        );
      })}
    </>
  );
}
