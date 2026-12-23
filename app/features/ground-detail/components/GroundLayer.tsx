import type { LatLngTuple } from "leaflet";
import { useMemo } from "react";
import { Polygon, Polyline } from "react-leaflet";
import { toDots, toLatLngs } from "~/features/ground-detail/model/calculation/groundGeometry.calculation";
import type { GroundPosition } from "~/features/ground-detail/model/groundDetail.model";
import { type GroundItem, GroundShape } from "~/features/ground-detail/model/groundItem.model";

export type GroundTone = "context" | "active" | "selected" | "origin";

type Props = {
  items: Pick<GroundItem, "shape" | "lines">[];
  tone: GroundTone;
};

type ShapeLayerProps = {
  positions: LatLngTuple[][];
  tone: GroundTone;
};

function linesOf(items: Props["items"], shape: GroundShape): GroundPosition[][] {
  return items.filter((item) => item.shape === shape).flatMap(({ lines }) => lines);
}

function LineLayer({ positions, tone }: ShapeLayerProps) {
  return (
    <Polyline
      positions={positions}
      className={`ground-line ground-line--${tone}`}
      interactive={false}
      smoothFactor={0}
      pathOptions={{ fill: false }}
    />
  );
}

function PointLayer({ positions, tone }: ShapeLayerProps) {
  return (
    <Polyline
      positions={positions}
      className={`ground-point ground-point--${tone}`}
      interactive={false}
      smoothFactor={0}
      noClip={true}
      pathOptions={{ fill: false, lineCap: "round" }}
    />
  );
}

export function GroundLayer({ items, tone }: Props) {
  const areas = useMemo(() => linesOf(items, GroundShape.Area).map((ring) => [toLatLngs(ring)]), [items]);
  const lines = useMemo(() => linesOf(items, GroundShape.Line).map(toLatLngs), [items]);
  const points = useMemo(() => toDots(linesOf(items, GroundShape.Point)), [items]);

  return (
    <>
      {areas.length > 0 && (
        <Polygon
          positions={areas}
          className={`ground-area ground-area--${tone}`}
          interactive={false}
          smoothFactor={0}
        />
      )}
      {lines.length > 0 && <LineLayer positions={lines} tone={tone} />}
      {points.length > 0 && <PointLayer positions={points} tone={tone} />}
    </>
  );
}
