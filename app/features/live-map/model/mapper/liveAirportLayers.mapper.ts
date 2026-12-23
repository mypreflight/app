import type { GeoJSONSourceSpecification, LayerSpecification } from "maplibre-gl";
import type { Airport } from "~/features/airport/model/airport.model";
import {
  AIRPORT_OUTLINE_MIN_ZOOM,
  type AirportLayout,
  AirportLayoutState,
} from "~/features/live-map/model/liveMap.model";
import { polygonSource } from "~/shared/lib/globeStyle";
import { roundedLatLngPolygon } from "~/shared/lib/roundedPolygon";
import type { BasemapTheme } from "~/shared/lib/versatilesBasemap";

export const AIRPORT_OUTLINE_SOURCE = "live-airport-outlines";

export type LiveAirportOverlay = Record<string, GeoJSONSourceSpecification>;

type OutlinePalette = {
  outline: string;
  outlineOpacity: number;
  selected: string;
};

const PALETTES: Record<BasemapTheme, OutlinePalette> = {
  light: { outline: "#6b7280", outlineOpacity: 0.05, selected: "#5850ec" },
  dark: { outline: "#9ca3af", outlineOpacity: 0.08, selected: "#8da2fb" },
};

const OUTLINE_CORNER_FRACTION = 0.03;

// The airports drawn as an outline: every one in view, and one a visitor asked for even before its outline was read.
// The airport drawn as MyPreflight Map brings its own.
export function outlinedAirports(
  outlines: ReadonlyMap<string, Airport>,
  layouts: ReadonlyMap<string, AirportLayout>,
  chartedAirportId: string | null,
): Airport[] {
  const airports = new Map(outlines);

  for (const { state, airport } of layouts.values()) {
    if (state === AirportLayoutState.Shown && airport !== null) airports.set(airport.id, airport);
  }
  if (chartedAirportId !== null) airports.delete(chartedAirportId);

  return [...airports.values()];
}

export function liveAirportOverlay(airports: Airport[], selectedAirportId: string | null): LiveAirportOverlay {
  return {
    [AIRPORT_OUTLINE_SOURCE]: polygonSource(
      airports
        .filter(({ shape }) => (shape?.length ?? 0) >= 3)
        .map(({ id, shape }) => ({
          ring: roundedLatLngPolygon(shape ?? [], OUTLINE_CORNER_FRACTION),
          properties: { selected: id === selectedAirportId },
        })),
    ),
  };
}

export function liveAirportLayers(theme: BasemapTheme): LayerSpecification[] {
  const palette = PALETTES[theme];

  return [
    {
      id: "live-airport-outline-fill",
      type: "fill",
      source: AIRPORT_OUTLINE_SOURCE,
      minzoom: AIRPORT_OUTLINE_MIN_ZOOM,
      paint: {
        "fill-color": ["case", ["get", "selected"], palette.selected, palette.outline],
        "fill-opacity": palette.outlineOpacity,
      },
    },
    {
      id: "live-airport-outline",
      type: "line",
      source: AIRPORT_OUTLINE_SOURCE,
      minzoom: AIRPORT_OUTLINE_MIN_ZOOM,
      layout: { "line-join": "round" },
      paint: {
        "line-color": ["case", ["get", "selected"], palette.selected, palette.outline],
        "line-width": ["case", ["get", "selected"], 1.75, 1.25],
        "line-opacity": ["case", ["get", "selected"], 1, 0.7],
      },
    },
  ];
}
