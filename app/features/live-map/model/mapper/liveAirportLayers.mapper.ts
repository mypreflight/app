import type { GeoJSONSourceSpecification, LayerSpecification } from "maplibre-gl";
import type { Airport } from "~/features/airport/model/airport.model";
import { runwayGeometry, terminalRing } from "~/features/flight/model/calculation/globeAirportOverlay.calculation";
import type { GlobeAirportScene } from "~/features/flight/model/globeAirportOverlay.model";
import {
  AIRPORT_OUTLINE_MIN_ZOOM,
  type AirportLayout,
  AirportLayoutState,
} from "~/features/live-map/model/liveMap.model";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import { lineSource, markOpacity, pointSource, polygonSource } from "~/shared/lib/globeStyle";
import { CHART_PALETTES } from "~/shared/lib/mapColors";
import { roundedLatLngPolygon } from "~/shared/lib/roundedPolygon";
import type { BasemapTheme } from "~/shared/lib/versatilesBasemap";

export const AIRPORT_OUTLINE_SOURCE = "live-airport-outlines";
export const AIRPORT_TERMINAL_SOURCE = "live-airport-terminals";
export const AIRPORT_RUNWAY_SOURCE = "live-airport-runways";
export const AIRPORT_RUNWAY_STRIPE_SOURCE = "live-airport-runway-stripes";
export const AIRPORT_RUNWAY_CHEVRON_SOURCE = "live-airport-runway-chevrons";
export const AIRPORT_RUNWAY_LENGTH_SOURCE = "live-airport-runway-lengths";
export const AIRPORT_RUNWAY_CENTERLINE_SOURCE = "live-airport-runway-centerlines";
export const AIRPORT_RUNWAY_DESIGNATOR_SOURCE = "live-airport-runway-designators";
export const AIRPORT_STAND_SOURCE = "live-airport-stands";
export const AIRPORT_GATE_SOURCE = "live-airport-gates";

export type LiveAirportOverlay = Record<string, GeoJSONSourceSpecification>;

type LayoutPalette = {
  outline: string;
  outlineOpacity: number;
  selected: string;
};

const PALETTES: Record<BasemapTheme, LayoutPalette> = {
  light: { outline: "#6b7280", outlineOpacity: 0.05, selected: "#5850ec" },
  dark: { outline: "#9ca3af", outlineOpacity: 0.08, selected: "#8da2fb" },
};

const RUNWAY_END_FILL = "#8b1d1d";

function uprightAlong(bearing: number): number {
  const along = (((bearing - 90) % 180) + 180) % 180;
  return along > 90 ? along - 180 : along;
}
const FEET_PER_METRE = 3.28084;
const OUTLINE_CORNER_FRACTION = 0.03;
const STRUCTURE_MIN_ZOOM = 10;
const MARKINGS_MIN_ZOOM = 14;
const DESIGNATOR_MIN_ZOOM = 12;
const GATE_LABEL_MIN_ZOOM = 14;
const STAND_LABEL_MIN_ZOOM = 15;

// The airports whose outline is drawn, and those whose layout a visitor asked for with everything in it. An airport
// with its layout shown is drawn from the layout's own read, so it shows even before its outline is in view.
export function liveAirportScenes(
  outlines: ReadonlyMap<string, Airport>,
  layouts: ReadonlyMap<string, AirportLayout>,
): GlobeAirportScene[] {
  const scenes: GlobeAirportScene[] = [];

  for (const layout of layouts.values()) {
    if (layout.state !== AirportLayoutState.Shown || layout.airport === null) continue;
    scenes.push({
      airport: layout.airport,
      runways: layout.runways,
      assignedRunwayId: null,
      terminals: layout.terminals,
      gates: layout.gates,
      parkingPositions: layout.parkingPositions,
      assignedParkingPositionId: null,
    });
  }

  const drawn = new Set(scenes.map(({ airport }) => airport.id));
  for (const airport of outlines.values()) {
    if (drawn.has(airport.id)) continue;
    scenes.push({
      airport,
      runways: [],
      assignedRunwayId: null,
      terminals: [],
      gates: [],
      parkingPositions: [],
      assignedParkingPositionId: null,
    });
  }

  return scenes;
}

export function liveAirportOverlay(scenes: GlobeAirportScene[], selectedAirportId: string | null): LiveAirportOverlay {
  const runways = runwayGeometry(scenes);

  return {
    [AIRPORT_OUTLINE_SOURCE]: polygonSource(
      scenes
        .filter(({ airport }) => (airport.shape?.length ?? 0) >= 3)
        .map(({ airport }) => ({
          ring: roundedLatLngPolygon(airport.shape ?? [], OUTLINE_CORNER_FRACTION),
          properties: { selected: airport.id === selectedAirportId },
        })),
    ),
    [AIRPORT_TERMINAL_SOURCE]: polygonSource(
      scenes.flatMap(({ terminals }) =>
        terminals.map(terminalRing).flatMap((ring) => (ring === null ? [] : [{ ring }])),
      ),
    ),
    [AIRPORT_RUNWAY_SOURCE]: polygonSource(runways.surfaces.map(({ ring }) => ({ ring }))),
    [AIRPORT_RUNWAY_STRIPE_SOURCE]: polygonSource(
      runways.stripes.map(({ ring, narrowAtZoomZero }) => ({ ring, properties: { narrowAtZoomZero } })),
    ),
    [AIRPORT_RUNWAY_CHEVRON_SOURCE]: polygonSource(
      runways.chevrons.map(({ ring, narrowAtZoomZero }) => ({ ring, properties: { narrowAtZoomZero } })),
    ),
    [AIRPORT_RUNWAY_LENGTH_SOURCE]: pointSource(
      runways.lengths.map(({ position, bearing, length }) => ({
        position,
        properties: {
          length: `${Math.round(length)}m ${Math.round(length * FEET_PER_METRE)}'`,
          rotation: uprightAlong(bearing),
        },
      })),
    ),
    [AIRPORT_RUNWAY_CENTERLINE_SOURCE]: lineSource(runways.centerlines.map((path) => ({ path }))),
    [AIRPORT_RUNWAY_DESIGNATOR_SOURCE]: pointSource(
      runways.designators
        .filter(({ threshold }) => threshold.designator !== "")
        .map(({ threshold, edge, course }) => ({
          position: edge,
          properties: { designator: threshold.designator, course, rotation: threshold.inbound },
        })),
    ),
    [AIRPORT_STAND_SOURCE]: pointSource(
      scenes.flatMap(({ parkingPositions }) =>
        parkingPositions.flatMap(({ name, coordinates }) =>
          coordinates === null
            ? []
            : [{ position: [coordinates.latitude, coordinates.longitude], properties: { name: standName(name) } }],
        ),
      ),
    ),
    [AIRPORT_GATE_SOURCE]: pointSource(
      scenes.flatMap(({ gates }) =>
        gates.flatMap(({ name, coordinates }) =>
          coordinates === null
            ? []
            : [{ position: [coordinates.latitude, coordinates.longitude], properties: { name } }],
        ),
      ),
    ),
  };
}

export function emptyAirportOverlay(): LiveAirportOverlay {
  return liveAirportOverlay([], null);
}

export function liveAirportLayers(theme: BasemapTheme, withText: boolean): LayerSpecification[] {
  const palette = PALETTES[theme];
  const chart = CHART_PALETTES[theme];
  const shapes: LayerSpecification[] = [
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
    {
      id: "live-airport-terminal-fill",
      type: "fill",
      source: AIRPORT_TERMINAL_SOURCE,
      minzoom: STRUCTURE_MIN_ZOOM,
      paint: { "fill-color": chart.terminal, "fill-opacity": 1 },
    },
    {
      id: "live-airport-terminal",
      type: "line",
      source: AIRPORT_TERMINAL_SOURCE,
      minzoom: STRUCTURE_MIN_ZOOM,
      layout: { "line-join": "round" },
      paint: { "line-color": chart.terminalEdge, "line-width": 1.25 },
    },
    {
      id: "live-airport-runway-casing",
      type: "line",
      source: AIRPORT_RUNWAY_SOURCE,
      minzoom: STRUCTURE_MIN_ZOOM,
      layout: { "line-join": "round" },
      paint: { "line-color": chart.runwayEdge, "line-width": 1.5, "line-opacity": chart.runwayEdgeOpacity },
    },
    {
      id: "live-airport-runway",
      type: "fill",
      source: AIRPORT_RUNWAY_SOURCE,
      minzoom: STRUCTURE_MIN_ZOOM,
      paint: { "fill-color": chart.runway, "fill-opacity": 1 },
    },
    {
      id: "live-airport-runway-chevron",
      type: "fill",
      source: AIRPORT_RUNWAY_CHEVRON_SOURCE,
      minzoom: MARKINGS_MIN_ZOOM,
      paint: { "fill-color": chart.chevron, "fill-opacity": markOpacity(0.95) },
    },
    {
      id: "live-airport-runway-stripe",
      type: "fill",
      source: AIRPORT_RUNWAY_STRIPE_SOURCE,
      minzoom: MARKINGS_MIN_ZOOM,
      paint: { "fill-color": chart.paint, "fill-opacity": markOpacity(0.95) },
    },
    {
      id: "live-airport-runway-centerline",
      type: "line",
      source: AIRPORT_RUNWAY_CENTERLINE_SOURCE,
      minzoom: MARKINGS_MIN_ZOOM,
      paint: {
        "line-color": chart.paint,
        "line-width": 1.25,
        "line-opacity": 0.85,
        "line-dasharray": [6.8, 4.5],
      },
    },
  ];

  if (!withText) {
    return shapes;
  }

  return [
    ...shapes,
    {
      id: "live-airport-runway-length",
      type: "symbol",
      source: AIRPORT_RUNWAY_LENGTH_SOURCE,
      minzoom: DESIGNATOR_MIN_ZOOM + 1,
      layout: {
        "text-field": ["get", "length"],
        "text-font": ["noto_sans_bold"],
        "text-size": 11,
        "text-rotate": ["get", "rotation"],
        "text-rotation-alignment": "map",
        "text-allow-overlap": true,
      },
      paint: { "text-color": chart.paint, "text-halo-color": chart.runway, "text-halo-width": 2.5 },
    },
    {
      id: "live-airport-runway-designator",
      type: "symbol",
      source: AIRPORT_RUNWAY_DESIGNATOR_SOURCE,
      minzoom: DESIGNATOR_MIN_ZOOM,
      layout: {
        "text-field": [
          "format",
          ["get", "designator"],
          { "font-scale": 1.15 },
          "\n",
          {},
          ["get", "course"],
          { "font-scale": 0.75 },
        ],
        "text-font": ["noto_sans_bold"],
        "text-size": 12,
        "text-line-height": 1,
        "text-rotate": ["get", "rotation"],
        "text-rotation-alignment": "map",
        "text-offset": [0, 1.5],
        "text-allow-overlap": true,
      },
      paint: { "text-color": "#ffffff", "text-halo-color": RUNWAY_END_FILL, "text-halo-width": 3 },
    },
    {
      id: "live-airport-gate-label",
      type: "symbol",
      source: AIRPORT_GATE_SOURCE,
      minzoom: GATE_LABEL_MIN_ZOOM,
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["noto_sans_bold"],
        "text-size": 10,
      },
      paint: { "text-color": chart.gateText, "text-halo-color": chart.gatePatch, "text-halo-width": 3 },
    },
    {
      id: "live-airport-stand-label",
      type: "symbol",
      source: AIRPORT_STAND_SOURCE,
      minzoom: STAND_LABEL_MIN_ZOOM,
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["noto_sans_bold"],
        "text-size": 10,
      },
      paint: { "text-color": chart.label, "text-halo-color": chart.standPatch, "text-halo-width": 3 },
    },
  ];
}
