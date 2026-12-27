import type { LatLngTuple } from "leaflet";
import {
  AIRPORT_BOX,
  EVERY_LABEL_ZOOM,
  LETTER_PX,
  LINE_PX,
  labelZooms,
  placedAll,
} from "~/features/route/model/calculation/labelRoom.calculation";
import type { EtopsRing, EtopsRingArc, EtopsRingLabel } from "~/features/route/model/etopsRings.model";
import type { LabelBox, PlacedLabel } from "~/features/route/model/mapLabel.model";
import { distanceInNauticalMiles } from "~/shared/lib/greatCircle";

/** How far the arc runs to either side of the place where the route crosses the ring. */
const ARC_REACH_NM = 330;

const STEPS_BETWEEN_FIXES = 20;

function isInside([latitude, longitude]: LatLngTuple, ring: LatLngTuple[]): boolean {
  return ring.reduce((inside, [fromLatitude, fromLongitude], index) => {
    const [toLatitude, toLongitude] = ring[(index + ring.length - 1) % ring.length];
    const isAcross =
      fromLatitude > latitude !== toLatitude > latitude &&
      longitude <
        ((toLongitude - fromLongitude) * (latitude - fromLatitude)) / (toLatitude - fromLatitude) + fromLongitude;

    return isAcross ? !inside : inside;
  }, false);
}

function pointsAlong(route: LatLngTuple[]): LatLngTuple[] {
  return route.slice(1).flatMap((to, index) => {
    const from = route[index];

    return Array.from({ length: STEPS_BETWEEN_FIXES }, (_, step): LatLngTuple => {
      const share = (step + 1) / STEPS_BETWEEN_FIXES;

      return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
    });
  });
}

function distance(a: LatLngTuple, b: LatLngTuple): number {
  return distanceInNauticalMiles({ latitude: a[0], longitude: a[1] }, { latitude: b[0], longitude: b[1] });
}

function arcAround(ring: EtopsRing, crossing: LatLngTuple, key: string): EtopsRingArc {
  const circle = ring.path.slice(0, -1);
  const nearest = circle.reduce(
    (best, point, index) => (distance(point, crossing) < distance(circle[best], crossing) ? index : best),
    0,
  );
  const reach = Math.max(2, Math.round(ARC_REACH_NM / distance(circle[0], circle[1])));
  const path = Array.from(
    { length: reach * 2 + 1 },
    (_, index) => circle[(nearest - reach + index + circle.length) % circle.length],
  );

  return { key, path, ring };
}

/** The stretches of the rule's limits that matter to the flight: where the route goes in and out of them. */
export function ringArcs(rings: EtopsRing[], route: LatLngTuple[]): EtopsRingArc[] {
  const points = pointsAlong(route);

  return rings
    .filter(({ kind }) => kind === "rule")
    .flatMap((ring) =>
      points
        .filter((point, index) => index > 0 && isInside(point, ring.path) !== isInside(points[index - 1], ring.path))
        .map((crossing, index) => arcAround(ring, crossing, `${ring.key}-${index}`)),
    );
}

function furthest(path: LatLngTuple[], isFurther: (point: LatLngTuple, than: LatLngTuple) => boolean): LatLngTuple {
  return path.reduce((best, point) => (isFurther(point, best) ? point : best));
}

function labelBox({ kind, airport, value, unit }: EtopsRing): LabelBox {
  const name = kind === "rule" ? `${airport} ${value} ${unit}` : `${value} ${unit}`;
  const halfWidth = (name.length * LETTER_PX) / 2;

  return { left: -halfWidth, right: halfWidth, top: -LINE_PX / 2, bottom: LINE_PX / 2 };
}

export function ringLabelMarks(labels: EtopsRingLabel[]): PlacedLabel[] {
  return labels.map(({ ring, position }) => ({ position, box: labelBox(ring) }));
}

/**
 * Circles are named at their southern edge and limits at their northern end, so the two are apart. A name waits until
 * the map is close enough to have room for it, the limits' first.
 */
export function ringLabels(rings: EtopsRing[], route: LatLngTuple[]): EtopsRingLabel[] {
  const limits = ringArcs(rings, route).map(({ key, ring, path }) => ({
    key,
    ring,
    position: furthest([path[0], path[path.length - 1]], (point, than) => point[0] > than[0]),
  }));
  const circles = rings
    .filter(({ kind }) => kind === "threshold")
    .map((ring) => ({ key: ring.key, ring, position: furthest(ring.path, (point, than) => point[0] < than[0]) }));
  const labels = [...limits, ...circles];
  const zooms = labelZooms(
    labels.map(({ key, ring, position }) => ({ key, position, box: labelBox(ring) })),
    placedAll(
      rings.map(({ centre }) => centre),
      AIRPORT_BOX,
    ),
  );

  return labels.map((label) => ({ ...label, shownFrom: zooms.get(label.key) ?? EVERY_LABEL_ZOOM }));
}
