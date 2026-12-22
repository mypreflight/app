import L from "leaflet";
import { Fragment, useMemo, useState } from "react";
import { Polygon, Polyline, SVGOverlay, useMap, useMapEvents } from "react-leaflet";
import { RUNWAY_MARKINGS_ZOOM_THRESHOLD } from "~/features/flight/components/Map/Element/zoomThresholds";
import type { Runway } from "~/features/runway";
import { computeRunwayPlate } from "~/features/runway/model/calculation/runwayMarkings.calculation";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";
import type { Ring } from "~/features/runway/model/runwayMarkings.model";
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
const PAINT_ZOOM = 22;

type PaintLayer = {
  key: string;
  className: string;
  rings: Ring[];
};

type RunwayPaintProps = {
  polygon: [number, number][];
  layers: PaintLayer[];
};

function RunwayPaint({ polygon, layers }: RunwayPaintProps) {
  const map = useMap();
  const frame = useMemo(() => {
    const bounds = L.latLngBounds(polygon);
    const origin = map.project(bounds.getNorthWest(), PAINT_ZOOM);
    const size = map.project(bounds.getSouthEast(), PAINT_ZOOM).subtract(origin);

    return { bounds, origin, viewBox: `0 0 ${size.x.toFixed(2)} ${size.y.toFixed(2)}` };
  }, [map, polygon]);
  const toPath = (rings: Ring[]) =>
    rings
      .map(
        (ring) =>
          `M${ring
            .map((point) => {
              const projected = map.project(point, PAINT_ZOOM).subtract(frame.origin);
              return `${projected.x.toFixed(2)} ${projected.y.toFixed(2)}`;
            })
            .join("L")}Z`,
      )
      .join("");

  return (
    <SVGOverlay
      key={frame.viewBox}
      bounds={frame.bounds}
      attributes={{ viewBox: frame.viewBox, preserveAspectRatio: "none", "pointer-events": "none" }}
    >
      {layers.map((layer) =>
        layer.rings.length > 0 ? <path key={layer.key} className={layer.className} d={toPath(layer.rings)} /> : null,
      )}
    </SVGOverlay>
  );
}

function surfaceClass(closed: boolean, confirmed: boolean, flown: boolean, inUse: boolean): string {
  if (closed) {
    return "rw-surface rw-surface--closed";
  }
  if (confirmed) {
    return "rw-surface rw-surface--confirmed";
  }
  if (flown) {
    return "rw-surface rw-surface--flight";
  }

  return inUse ? "rw-surface rw-surface--in-use" : "rw-surface";
}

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
        const surface = surfaceClass(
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
