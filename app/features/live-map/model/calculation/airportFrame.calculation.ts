import type { LiveMapBounds } from "~/features/live-map/model/liveMap.model";
import type { Coordinates } from "~/shared/models/coordinates";

export type FrameRoom = {
  width: number;
  height: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
};

export type AirportFrame = {
  center: Coordinates;
  zoom: number;
};

const WORLD_PX = 512;

function worldX(longitude: number): number {
  return (longitude + 180) / 360;
}

function worldY(latitude: number): number {
  const sine = Math.sin((latitude * Math.PI) / 180);

  return 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI);
}

function latitudeAt(y: number): number {
  return (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
}

// Where the map has to look to show the bounds inside the room left by what covers it; null when nothing is left. The
// room lies within the part of the map its own padding leaves, whose middle is the camera's centre. MapLibre's
// fitBounds isn't used: on the globe it zooms out to a continent once the room is far off centre, as under the card on
// a phone. An airport is small enough for this flat sum to hold on the globe too.
export function airportFrame(bounds: LiveMapBounds, room: FrameRoom, mostZoom: number): AirportFrame | null {
  const width = room.width - room.left - room.right;
  const height = room.height - room.top - room.bottom;
  if (width <= 0 || height <= 0) return null;

  const [west, east] = [worldX(bounds.west), worldX(bounds.east)];
  const [north, south] = [worldY(bounds.north), worldY(bounds.south)];
  const scale = Math.min(width / (east - west), height / (south - north), WORLD_PX * 2 ** mostZoom);
  const x = (west + east) / 2 - (room.left - room.right) / 2 / scale;
  const y = (north + south) / 2 - (room.top - room.bottom) / 2 / scale;

  return {
    center: { latitude: latitudeAt(y), longitude: x * 360 - 180 },
    zoom: Math.log2(scale / WORLD_PX),
  };
}
