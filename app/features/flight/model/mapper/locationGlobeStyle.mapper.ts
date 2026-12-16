import type { LayerSpecification } from "maplibre-gl";
import type { GlobeStyle } from "~/shared/lib/globeStyle";

const RGB = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/;
const NIGHT_SEA = "rgb(25,32,70)";
const NIGHT_SEA_SOURCE = "rgb(26,26,28)";
const DAY_WATER: Record<string, string> = {
  "rgb(195,201,203)": "rgb(160,186,238)",
  "rgb(179,188,191)": "rgb(146,174,230)",
};
const LABEL_MIN_ZOOM = 6;

function channel(value: number): number {
  return Math.min(255, Math.round(value));
}

function nightTint(color: string): string {
  const match = RGB.exec(color);

  if (match === null) {
    return color;
  }

  const [, red, green, blue, alpha] = match;
  const tinted = [2 + 0.78 * Number(red), 5 + 0.86 * Number(green), 16 + 1.32 * Number(blue)].map(channel).join(",");

  return alpha === undefined ? `rgb(${tinted})` : `rgba(${tinted},${alpha})`;
}

function tintValue(value: unknown): unknown {
  if (typeof value === "string") return nightTint(value);
  if (Array.isArray(value)) return value.map(tintValue);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, tintValue(entry)]));
  }

  return value;
}

function isSea(layer: LayerSpecification): boolean {
  return layer.type === "fill" && layer.id.startsWith("water-") && layer.paint?.["fill-color"] === NIGHT_SEA_SOURCE;
}

function nightLayer(layer: LayerSpecification): LayerSpecification {
  if (isSea(layer)) {
    return { ...layer, paint: { ...layer.paint, "fill-color": NIGHT_SEA } } as LayerSpecification;
  }

  return "paint" in layer && layer.paint !== undefined
    ? ({ ...layer, paint: tintValue(layer.paint) } as LayerSpecification)
    : layer;
}

function dayLayer(layer: LayerSpecification): LayerSpecification {
  if (!layer.id.startsWith("water-") || !("paint" in layer) || layer.paint === undefined) {
    return layer;
  }

  const paint = Object.fromEntries(
    Object.entries(layer.paint).map(([key, value]) => [
      key,
      typeof value === "string" && value in DAY_WATER ? DAY_WATER[value] : value,
    ]),
  );

  return { ...layer, paint } as LayerSpecification;
}

function withLateLabels(layer: LayerSpecification): LayerSpecification {
  return layer.type === "symbol" ? { ...layer, minzoom: Math.max(layer.minzoom ?? 0, LABEL_MIN_ZOOM) } : layer;
}

export function locationGlobeBasemap(basemap: GlobeStyle, dark: boolean): GlobeStyle {
  const layers = basemap.layers.map(dark ? nightLayer : dayLayer);

  return { ...basemap, layers: layers.map(withLateLabels) };
}
