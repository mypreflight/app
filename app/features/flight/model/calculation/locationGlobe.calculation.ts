import type { LocationGlobeFrame } from "~/features/flight/model/locationGlobe.model";
import { clampUnit, smoothStep } from "~/shared/lib/easing";
import { radiusShowingWholeGlobe } from "~/shared/lib/globeCamera";
import { toRadians } from "~/shared/lib/greatCircle";

const BOARD_WIDTH = 600;
const BOX_HEIGHT = 400;
const CELL_HEIGHT = 570;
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

function boardUnit(boxWidth: number): number {
  return boxWidth / BOARD_WIDTH;
}

function cameraDistance({ width, stretch }: LocationGlobeFrame): number {
  return CAMERA_DISTANCE_PER_HEIGHT * (CELL_HEIGHT * boardUnit(width) + stretch);
}

function silhouetteOf(radius: number, distance: number): number {
  return (distance * radius) / Math.sqrt((distance + radius) ** 2 - radius ** 2);
}

const REST_SILHOUETTE = silhouetteOf(SPHERE_RADIUS, CAMERA_DISTANCE_PER_HEIGHT * CELL_HEIGHT);

function latitudeScale(latitude: number): number {
  return Math.cos(toRadians(Math.min(Math.abs(latitude), MAX_MERCATOR_LATITUDE)));
}

export function globeStretch(boxWidth: number, boxHeight: number): number {
  return Math.max(0, boxHeight - (BOX_HEIGHT / BOARD_WIDTH) * boxWidth);
}

export function sphereRadius(frame: LocationGlobeFrame, depth: number, sunk: number): number {
  const rest = radiusShowingWholeGlobe(REST_SILHOUETTE * boardUnit(frame.width), cameraDistance(frame));

  return rest * 2 ** depth * (1 - SINK_SHRINK * sunk);
}

export function globeZoom(frame: LocationGlobeFrame, latitude: number, depth: number, sunk: number): number {
  const radius = sphereRadius(frame, depth, sunk);

  return Math.log2((radius * 2 * Math.PI * latitudeScale(latitude)) / TILE_SIZE);
}

export function principalOffset({ width, stretch }: LocationGlobeFrame, depth: number): number {
  const dive = smoothStep(depth / DIVE_SHIFT_DEPTH);

  return ((REST_SHIFT + DIVE_SHIFT * dive) / 2) * boardUnit(width) - (stretch / 2) * (1 - dive);
}

export function silhouetteRadius(frame: LocationGlobeFrame, depth: number, sunk: number): number {
  return silhouetteOf(sphereRadius(frame, depth, sunk), cameraDistance(frame));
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
