import { clampUnit, smoothStep } from "~/shared/lib/easing";
import { toRadians } from "~/shared/lib/greatCircle";

const BOARD_WIDTH = 600;
const CELL_HEIGHT = 570;
const CELL_OVERHANG = 170;
const SPHERE_RADIUS = 334.29;
const REST_SHIFT = 30;
const DIVE_SHIFT = 160;
const DIVE_SHIFT_DEPTH = 1.4;
const GROUND_FRAME_DEPTH = 0.28;
const EDGE_FADE_START = 0.23;
const EDGE_FADE_DEPTH = 1.5;
const SINK_DROP = 70;
const SINK_SHRINK = 0.264;
const RISE_DROP = 110;
const RISE_SCALE_FROM = 0.66;
const CAMERA_DISTANCE_PER_HEIGHT = 1.5;
const TILE_SIZE = 512;
const MAX_MERCATOR_LATITUDE = 85.051129;

export const GLOBE_CELL_HEIGHT_SHARE = CELL_HEIGHT / BOARD_WIDTH;
export const GLOBE_CENTRE_SHARE = (CELL_HEIGHT / 2 + REST_SHIFT / 2) / CELL_HEIGHT;
export const GROUND_FRAME_SHARE = CELL_OVERHANG / CELL_HEIGHT;

function boardUnit(boxWidth: number): number {
  return boxWidth / BOARD_WIDTH;
}

function latitudeScale(latitude: number): number {
  return Math.cos(toRadians(Math.min(Math.abs(latitude), MAX_MERCATOR_LATITUDE)));
}

export function sphereRadius(boxWidth: number, depth: number, sunk: number): number {
  return SPHERE_RADIUS * boardUnit(boxWidth) * 2 ** depth * (1 - SINK_SHRINK * sunk);
}

export function globeZoom(boxWidth: number, latitude: number, depth: number, sunk: number): number {
  const radius = sphereRadius(boxWidth, depth, sunk);

  return Math.log2((radius * 2 * Math.PI * latitudeScale(latitude)) / TILE_SIZE);
}

export function depthAtZoom(boxWidth: number, latitude: number, zoom: number): number {
  return zoom - globeZoom(boxWidth, latitude, 0, 0);
}

export function principalShift(boxWidth: number, depth: number): number {
  return (REST_SHIFT + DIVE_SHIFT * smoothStep(depth / DIVE_SHIFT_DEPTH)) * boardUnit(boxWidth);
}

export function silhouetteRadius(boxWidth: number, depth: number, sunk: number): number {
  const radius = sphereRadius(boxWidth, depth, sunk);
  const distance = CAMERA_DISTANCE_PER_HEIGHT * CELL_HEIGHT * boardUnit(boxWidth);

  return (distance * radius) / Math.sqrt((distance + radius) ** 2 - radius ** 2);
}

export function groundFrame(depth: number): number {
  return smoothStep(depth / GROUND_FRAME_DEPTH);
}

export function edgeFade(depth: number): number {
  return 1 - smoothStep((depth - EDGE_FADE_START) / EDGE_FADE_DEPTH);
}

export function sunkAmount(sink: number, depth: number): number {
  return clampUnit(sink) * (1 - groundFrame(depth));
}

export function sinkDrop(boxWidth: number, sunk: number): number {
  return SINK_DROP * sunk * boardUnit(boxWidth);
}

export function riseDrop(boxWidth: number, eased: number): number {
  return (1 - eased) * RISE_DROP * boardUnit(boxWidth);
}

export function riseScale(eased: number): number {
  return RISE_SCALE_FROM + (1 - RISE_SCALE_FROM) * eased;
}

export function labelOpacity(depth: number): number {
  return clampUnit((0.68 - depth) / 0.45);
}

export function rimOpacity(depth: number): number {
  return 0.32 * clampUnit((0.48 - depth) / 0.35);
}

export function routeOpacity(depth: number): number {
  return clampUnit((5.98 - depth) / 3);
}

export function endpointOpacity(depth: number): number {
  return clampUnit((5.98 - depth) / 2);
}
