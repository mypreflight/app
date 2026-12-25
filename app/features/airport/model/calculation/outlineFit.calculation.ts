import type { Point2D } from "~/shared/lib/roundedPolygon";
import type { Coordinates } from "~/shared/models/coordinates";

export type OutlineFit = {
  path: string;
  place: (at: Coordinates) => Point2D;
};

export function fitOutline(shape: Coordinates[], width: number, height: number, padding: number): OutlineFit {
  const meanLatitude = shape.reduce((sum, { latitude }) => sum + latitude, 0) / shape.length;
  const squeeze = Math.cos((meanLatitude * Math.PI) / 180);
  const easts = shape.map(({ longitude }) => longitude * squeeze);
  const norths = shape.map(({ latitude }) => latitude);
  const [west, east] = [Math.min(...easts), Math.max(...easts)];
  const [south, north] = [Math.min(...norths), Math.max(...norths)];
  const scale = Math.min((width - 2 * padding) / (east - west || 1), (height - 2 * padding) / (north - south || 1));
  const left = (width - (east - west) * scale) / 2;
  const top = (height - (north - south) * scale) / 2;
  const place = ({ longitude, latitude }: Coordinates): Point2D => ({
    x: left + (longitude * squeeze - west) * scale,
    y: top + (north - latitude) * scale,
  });
  const path = shape
    .map(place)
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join("");

  return { path: `${path}Z`, place };
}
