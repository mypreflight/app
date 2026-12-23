export type SizeStop = [zoom: number, scale: number];

export const AIRCRAFT_IMAGE_PX = 32;
export const AIRCRAFT_SIZES: SizeStop[] = [
  [2, 0.3],
  [6, 0.55],
  [9, 0.7],
  [12, 0.85],
];
export const SELECTED_AIRCRAFT_SIZES: SizeStop[] = [
  [2, 0.45],
  [6, 0.7],
  [9, 0.85],
  [12, 1],
];

// The width MapLibre draws an aircraft at, so one drawn over an airport's map covers its own glyph exactly.
export function aircraftPixels(zoom: number, isSelected: boolean): number {
  const stops = isSelected ? SELECTED_AIRCRAFT_SIZES : AIRCRAFT_SIZES;
  const above = stops.findIndex(([stop]) => stop > zoom);
  if (above === 0) return stops[0][1] * AIRCRAFT_IMAGE_PX;
  if (above === -1) return stops[stops.length - 1][1] * AIRCRAFT_IMAGE_PX;

  const [lowerZoom, lowerScale] = stops[above - 1];
  const [upperZoom, upperScale] = stops[above];
  const progress = (zoom - lowerZoom) / (upperZoom - lowerZoom);

  return (lowerScale + (upperScale - lowerScale) * progress) * AIRCRAFT_IMAGE_PX;
}
