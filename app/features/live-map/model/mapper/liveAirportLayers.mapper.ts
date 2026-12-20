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
import { lineSource, pointSource, polygonSource } from "~/shared/lib/globeStyle";
import { TERMINAL_COLOR } from "~/shared/lib/mapColors";
import { roundedLatLngPolygon } from "~/shared/lib/roundedPolygon";
import type { BasemapTheme } from "~/shared/lib/versatilesBasemap";

export const AIRPORT_OUTLINE_SOURCE = "live-airport-outlines";
export const AIRPORT_TERMINAL_SOURCE = "live-airport-terminals";
export const AIRPORT_RUNWAY_SOURCE = "live-airport-runways";
export const AIRPORT_RUNWAY_MARKING_SOURCE = "live-airport-runway-markings";
export const AIRPORT_RUNWAY_BAND_SOURCE = "live-airport-runway-bands";
export const AIRPORT_RUNWAY_CENTERLINE_SOURCE = "live-airport-runway-centerlines";
export const AIRPORT_RUNWAY_DESIGNATOR_SOURCE = "live-airport-runway-designators";
export const AIRPORT_STAND_SOURCE = "live-airport-stands";
export const AIRPORT_GATE_SOURCE = "live-airport-gates";

export type LiveAirportOverlay = Record<string, GeoJSONSourceSpecification>;

type LayoutPalette = {
  outline: string;
  outlineOpacity: number;
  selected: string;
  runway: string;
  runwayOpacity: number;
  paint: string;
  text: string;
  halo: string;
  stand: string;
  gate: string;
  gateText: string;
  pointRing: string;
};

const PALETTES: Record<BasemapTheme, LayoutPalette> = {
  light: {
    outline: "#6b7280",
    outlineOpacity: 0.05,
    selected: "#5850ec",
    runway: "#64748b",
    runwayOpacity: 0.88,
    paint: "#f8fafc",
    text: "#374151",
    halo: "#ffffff",
    stand: "#4b5563",
    gate: "#ca8a04",
    gateText: "#854d0e",
    pointRing: "#ffffff",
  },
  dark: {
    outline: "#9ca3af",
    outlineOpacity: 0.08,
    selected: "#8da2fb",
    runway: "#94a3b8",
    runwayOpacity: 0.6,
    paint: "#0f172a",
    text: "#e5e7eb",
    halo: "#030712",
    stand: "#cbd5e1",
    gate: "#facc15",
    gateText: "#fde68a",
    pointRing: "#030712",
  },
};

const OUTLINE_CORNER_FRACTION = 0.03;
const STRUCTURE_MIN_ZOOM = 10;
const MARKINGS_MIN_ZOOM = 14;
const DESIGNATOR_MIN_ZOOM = 12;
const POINT_MIN_ZOOM = 13;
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
    [AIRPORT_RUNWAY_MARKING_SOURCE]: polygonSource(runways.markings.map((ring) => ({ ring }))),
    [AIRPORT_RUNWAY_BAND_SOURCE]: polygonSource(runways.bands.map((ring) => ({ ring }))),
    [AIRPORT_RUNWAY_CENTERLINE_SOURCE]: lineSource(runways.centerlines.map((path) => ({ path }))),
    [AIRPORT_RUNWAY_DESIGNATOR_SOURCE]: pointSource(
      runways.designators
        .filter(({ threshold }) => threshold.designator !== "")
        .map(({ threshold }) => ({
          position: threshold.designatorPosition,
          properties: { designator: threshold.designator },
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
  const dark = theme === "dark";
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
      paint: { "fill-color": TERMINAL_COLOR, "fill-opacity": dark ? 0.2 : 0.12 },
    },
    {
      id: "live-airport-terminal",
      type: "line",
      source: AIRPORT_TERMINAL_SOURCE,
      minzoom: STRUCTURE_MIN_ZOOM,
      layout: { "line-join": "round" },
      paint: { "line-color": TERMINAL_COLOR, "line-width": 1.25 },
    },
    {
      id: "live-airport-runway",
      type: "fill",
      source: AIRPORT_RUNWAY_SOURCE,
      minzoom: STRUCTURE_MIN_ZOOM,
      paint: { "fill-color": palette.runway, "fill-opacity": palette.runwayOpacity },
    },
    {
      id: "live-airport-runway-marking",
      type: "fill",
      source: AIRPORT_RUNWAY_MARKING_SOURCE,
      minzoom: MARKINGS_MIN_ZOOM,
      paint: { "fill-color": palette.paint, "fill-opacity": dark ? 0.6 : 0.9 },
    },
    {
      id: "live-airport-runway-band",
      type: "fill",
      source: AIRPORT_RUNWAY_BAND_SOURCE,
      minzoom: MARKINGS_MIN_ZOOM,
      paint: { "fill-color": palette.paint, "fill-opacity": dark ? 0.3 : 0.45 },
    },
    {
      id: "live-airport-runway-centerline",
      type: "line",
      source: AIRPORT_RUNWAY_CENTERLINE_SOURCE,
      minzoom: MARKINGS_MIN_ZOOM,
      paint: {
        "line-color": palette.paint,
        "line-width": 1.25,
        "line-opacity": dark ? 0.55 : 0.85,
        "line-dasharray": [6.8, 4.5],
      },
    },
    {
      id: "live-airport-stand",
      type: "circle",
      source: AIRPORT_STAND_SOURCE,
      minzoom: POINT_MIN_ZOOM,
      paint: {
        "circle-color": palette.stand,
        "circle-radius": ["interpolate", ["linear"], ["zoom"], POINT_MIN_ZOOM, 2, 17, 4],
        "circle-stroke-color": palette.pointRing,
        "circle-stroke-width": 1,
      },
    },
    {
      id: "live-airport-gate",
      type: "circle",
      source: AIRPORT_GATE_SOURCE,
      minzoom: POINT_MIN_ZOOM,
      paint: {
        "circle-color": palette.pointRing,
        "circle-radius": ["interpolate", ["linear"], ["zoom"], POINT_MIN_ZOOM, 2.5, 17, 4.5],
        "circle-stroke-color": palette.gate,
        "circle-stroke-width": 1.5,
      },
    },
  ];

  if (!withText) {
    return shapes;
  }

  return [
    ...shapes,
    {
      id: "live-airport-runway-designator",
      type: "symbol",
      source: AIRPORT_RUNWAY_DESIGNATOR_SOURCE,
      minzoom: DESIGNATOR_MIN_ZOOM,
      layout: {
        "text-field": ["get", "designator"],
        "text-font": ["noto_sans_bold"],
        "text-size": 11,
        "text-allow-overlap": true,
      },
      paint: { "text-color": palette.text, "text-halo-color": palette.halo, "text-halo-width": 1.5 },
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
        "text-anchor": "left",
        "text-offset": [0.6, 0],
      },
      paint: { "text-color": palette.gateText, "text-halo-color": palette.halo, "text-halo-width": 1.5 },
    },
    {
      id: "live-airport-stand-label",
      type: "symbol",
      source: AIRPORT_STAND_SOURCE,
      minzoom: STAND_LABEL_MIN_ZOOM,
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["noto_sans_regular"],
        "text-size": 10,
        "text-anchor": "left",
        "text-offset": [0.5, 0],
      },
      paint: { "text-color": palette.text, "text-halo-color": palette.halo, "text-halo-width": 1.5 },
    },
  ];
}
