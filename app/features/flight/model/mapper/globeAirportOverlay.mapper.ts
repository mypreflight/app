import type { ThemeMode } from "flowbite-react";
import {
  AIRPORT_SHAPE_ZOOM_THRESHOLD,
  AIRPORT_STRUCTURE_ZOOM_THRESHOLD,
  RUNWAY_APPROACH_DETAIL_ZOOM_THRESHOLD,
  RUNWAY_APPROACH_ZOOM_THRESHOLD,
  RUNWAY_MARKINGS_ZOOM_THRESHOLD,
  RUNWAY_ZOOM_THRESHOLD,
} from "~/features/flight/components/Map/Element/zoomThresholds";
import {
  globeZoom,
  runwayGeometry,
  terminalRing,
} from "~/features/flight/model/calculation/globeAirportOverlay.calculation";
import type { GlobeAirportScene } from "~/features/flight/model/globeAirportOverlay.model";
import { type GlobeOverlay, lineSource, markOpacity, polygonSource } from "~/shared/lib/globeStyle";
import { CHART_PALETTES, FLIGHT_COLOR } from "~/shared/lib/mapColors";
import { roundedLatLngPolygon } from "~/shared/lib/roundedPolygon";

const AIRPORT_CORNER_FRACTION = 0.03;

export function globeAirportOverlay(scenes: GlobeAirportScene[], mode: ThemeMode): GlobeOverlay {
  const dark = mode === "dark";
  const runways = runwayGeometry(scenes);
  const chart = CHART_PALETTES[dark ? "dark" : "light"];
  const approachColor = dark ? "#a5b4fc" : "#4338ca";

  const shapes = scenes
    .filter(({ airport }) => airport.shape && airport.shape.length >= 3)
    .map(({ airport }) => ({ ring: roundedLatLngPolygon(airport.shape ?? [], AIRPORT_CORNER_FRACTION) }));
  const terminals = scenes.flatMap(({ terminals }) =>
    terminals.map(terminalRing).flatMap((ring) => (ring === null ? [] : [{ ring }])),
  );

  return {
    sources: {
      "airport-shapes": polygonSource(shapes),
      "airport-terminals": polygonSource(terminals),
      "airport-approaches": lineSource(runways.approaches.map(({ centerline }) => ({ path: centerline }))),
      "airport-approach-ticks": lineSource(
        runways.approaches.flatMap(({ ticks }) => ticks.map((tick) => ({ path: tick }))),
      ),
      "airport-runways": polygonSource(runways.surfaces.map(({ ring, active }) => ({ ring, properties: { active } }))),
      "airport-runway-stripes": polygonSource(
        runways.stripes.map(({ ring, narrowAtZoomZero }) => ({ ring, properties: { narrowAtZoomZero } })),
      ),
      "airport-runway-chevrons": polygonSource(
        runways.chevrons.map(({ ring, narrowAtZoomZero }) => ({ ring, properties: { narrowAtZoomZero } })),
      ),
      "airport-runway-centerlines": lineSource(runways.centerlines.map((segment) => ({ path: segment }))),
    },
    layers: [
      {
        id: "airport-shapes-fill",
        type: "fill",
        source: "airport-shapes",
        minzoom: globeZoom(AIRPORT_SHAPE_ZOOM_THRESHOLD),
        paint: { "fill-color": FLIGHT_COLOR, "fill-opacity": dark ? 0.12 : 0.07 },
      },
      {
        id: "airport-shapes-outline",
        type: "line",
        source: "airport-shapes",
        minzoom: globeZoom(AIRPORT_SHAPE_ZOOM_THRESHOLD),
        layout: { "line-join": "round" },
        paint: { "line-color": FLIGHT_COLOR, "line-width": 1.5 },
      },
      {
        id: "airport-terminals-fill",
        type: "fill",
        source: "airport-terminals",
        minzoom: globeZoom(AIRPORT_STRUCTURE_ZOOM_THRESHOLD),
        paint: { "fill-color": chart.terminal, "fill-opacity": 1 },
      },
      {
        id: "airport-terminals-outline",
        type: "line",
        source: "airport-terminals",
        minzoom: globeZoom(AIRPORT_STRUCTURE_ZOOM_THRESHOLD),
        layout: { "line-join": "round" },
        paint: { "line-color": chart.terminalEdge, "line-width": 1.25 },
      },
      {
        id: "airport-approaches",
        type: "line",
        source: "airport-approaches",
        minzoom: globeZoom(RUNWAY_APPROACH_ZOOM_THRESHOLD),
        layout: { "line-cap": "round" },
        paint: {
          "line-color": approachColor,
          "line-width": 3.25,
          "line-opacity": 0.9,
          "line-dasharray": [0.15, 3.1],
        },
      },
      {
        id: "airport-approach-ticks",
        type: "line",
        source: "airport-approach-ticks",
        minzoom: globeZoom(RUNWAY_APPROACH_DETAIL_ZOOM_THRESHOLD),
        paint: { "line-color": approachColor, "line-width": 1.5, "line-opacity": dark ? 0.65 : 0.6 },
      },
      {
        id: "airport-runway-flight-outline",
        type: "line",
        source: "airport-runways",
        minzoom: globeZoom(RUNWAY_ZOOM_THRESHOLD),
        filter: ["==", ["get", "active"], true],
        layout: { "line-join": "round" },
        paint: {
          "line-color": chart.flightRunwayOutline,
          "line-width": ["interpolate", ["linear"], ["zoom"], 12, 3, 14, 3.2, 15, 6.4, 16, 7],
          "line-offset": ["interpolate", ["linear"], ["zoom"], 12, -4.5, 14, -4.6, 15, -6.2, 16, -6.5],
        },
      },
      {
        id: "airport-runway-casing",
        type: "line",
        source: "airport-runways",
        minzoom: globeZoom(RUNWAY_ZOOM_THRESHOLD),
        layout: { "line-join": "round" },
        paint: { "line-color": chart.runwayEdge, "line-width": 1.5, "line-opacity": chart.runwayEdgeOpacity },
      },
      {
        id: "airport-runway-surface",
        type: "fill",
        source: "airport-runways",
        minzoom: globeZoom(RUNWAY_ZOOM_THRESHOLD),
        paint: { "fill-color": ["case", ["get", "active"], chart.flightRunway, chart.runway], "fill-opacity": 1 },
      },
      {
        id: "airport-runway-chevrons",
        type: "fill",
        source: "airport-runway-chevrons",
        minzoom: globeZoom(RUNWAY_MARKINGS_ZOOM_THRESHOLD),
        paint: { "fill-color": chart.chevron, "fill-opacity": markOpacity(0.95) },
      },
      {
        id: "airport-runway-stripes",
        type: "fill",
        source: "airport-runway-stripes",
        minzoom: globeZoom(RUNWAY_MARKINGS_ZOOM_THRESHOLD),
        paint: { "fill-color": chart.paint, "fill-opacity": markOpacity(0.95) },
      },
      {
        id: "airport-runway-centerlines",
        type: "line",
        source: "airport-runway-centerlines",
        minzoom: globeZoom(RUNWAY_MARKINGS_ZOOM_THRESHOLD),
        paint: {
          "line-color": chart.paint,
          "line-width": 1.25,
          "line-opacity": 0.85,
          "line-dasharray": [6.8, 4.5],
        },
      },
    ],
  };
}
