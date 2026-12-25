import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import type { ExpressionSpecification, LayerSpecification } from "maplibre-gl";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { MapProjection } from "~/features/flight/hooks/useMapProjection";
import {
  AIRCRAFT_SIZES,
  SELECTED_AIRCRAFT_SIZES,
  type SizeStop,
} from "~/features/live-map/model/calculation/aircraftSize.calculation";
import { isOnGround } from "~/features/live-map/model/calculation/livePhase.calculation";
import type { TrackPosition } from "~/features/live-map/model/calculation/liveTrack.calculation";
import { GROUND_AIRCRAFT_MIN_ZOOM, type LiveFlight } from "~/features/live-map/model/liveMap.model";
import { composeGlobeStyle, type GlobeStyle } from "~/shared/lib/globeStyle";
import type { BasemapTheme } from "~/shared/lib/versatilesBasemap";

export const AIRCRAFT_SOURCE = "live-aircraft";
export const SELECTED_AIRCRAFT_SOURCE = "live-aircraft-selected";
export const AIRPORT_SOURCE = "live-airports";
export const SELECTED_AIRPORT_SOURCE = "live-airport-selected";
export const SELECTED_TRACK_SOURCE = "live-track-selected";
export const AIRCRAFT_IMAGE = "live-aircraft";

export const AIRCRAFT_AIR_LAYER = "live-aircraft-air";
export const AIRCRAFT_GROUND_LAYER = "live-aircraft-ground";
export const AIRCRAFT_SELECTED_LAYER = "live-aircraft-selected";
export const AIRPORT_CLUSTER_LAYER = "live-airport-clusters";
export const AIRPORT_CLUSTER_COUNT_LAYER = "live-airport-cluster-counts";
export const AIRPORT_POINT_LAYER = "live-airport-points";
export const AIRPORT_LABEL_LAYER = "live-airport-labels";
export const AIRPORT_SELECTED_LAYER = "live-airport-selected";
export const TRACK_SELECTED_LAYER = "live-track-selected";

export const AIRPORT_CLUSTER_RADIUS = 44;
export const AIRPORT_CLUSTER_MAX_ZOOM = 7;

export const CLICKABLE_LAYERS = [
  AIRCRAFT_SELECTED_LAYER,
  AIRCRAFT_AIR_LAYER,
  AIRCRAFT_GROUND_LAYER,
  AIRPORT_POINT_LAYER,
  AIRPORT_CLUSTER_LAYER,
];

type LivePalette = {
  aircraft: string;
  aircraftHalo: string;
  selected: string;
  clusterFill: string;
  clusterStroke: string;
  clusterText: string;
  airportFill: string;
  airportStroke: string;
  airportText: string;
  airportHalo: string;
};

const PALETTES: Record<BasemapTheme, LivePalette> = {
  light: {
    aircraft: "#374151",
    aircraftHalo: "#ffffff",
    selected: "#5850ec",
    clusterFill: "#ffffff",
    clusterStroke: "#9ca3af",
    clusterText: "#374151",
    airportFill: "#ffffff",
    airportStroke: "#4b5563",
    airportText: "#4b5563",
    airportHalo: "#ffffff",
  },
  dark: {
    aircraft: "#d1d5db",
    aircraftHalo: "#030712",
    selected: "#8da2fb",
    clusterFill: "#111827",
    clusterStroke: "#6b7280",
    clusterText: "#e5e7eb",
    airportFill: "#111827",
    airportStroke: "#9ca3af",
    airportText: "#9ca3af",
    airportHalo: "#030712",
  },
};

function sizeByZoom(stops: SizeStop[]): ExpressionSpecification {
  return ["interpolate", ["linear"], ["zoom"], ...stops.flat()] as ExpressionSpecification;
}

function aircraftFeature(flight: LiveFlight): Feature<Point> {
  const { latitude, longitude, track } = flight.position;

  return {
    type: "Feature",
    id: flight.id,
    properties: { id: flight.id, track: track ?? 0, ground: isOnGround(flight) },
    geometry: { type: "Point", coordinates: [longitude, latitude] },
  };
}

export function aircraftCollection(flights: LiveFlight[]): FeatureCollection<Point> {
  return { type: "FeatureCollection", features: flights.map(aircraftFeature) };
}

export function selectedAircraftCollection(flight: LiveFlight | null): FeatureCollection<Point> {
  return { type: "FeatureCollection", features: flight === null ? [] : [aircraftFeature(flight)] };
}

function airportFeature(airport: AirportMarker): Feature<Point> {
  return {
    type: "Feature",
    properties: { icao: airport.icaoCode },
    geometry: { type: "Point", coordinates: [airport.location.longitude, airport.location.latitude] },
  };
}

export function selectedTrackCollection(line: TrackPosition[]): FeatureCollection<LineString> {
  return {
    type: "FeatureCollection",
    features:
      line.length < 2 ? [] : [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } }],
  };
}

// An airport drawn as MyPreflight Map has neither point nor code over it: the map itself says where it is.
export function airportCollection(airports: AirportMarker[], chartedId: string | null): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: airports.filter(({ id }) => id !== chartedId).map(airportFeature),
  };
}

export function selectedAirportCollection(
  airport: AirportMarker | null,
  chartedId: string | null,
): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: airport === null || airport.id === chartedId ? [] : [airportFeature(airport)],
  };
}

function aircraftLayer(id: string, source: string, palette: LivePalette, ground: boolean | null): LayerSpecification {
  const selected = ground === null;

  return {
    id,
    type: "symbol",
    source,
    ...(ground === true ? { minzoom: GROUND_AIRCRAFT_MIN_ZOOM } : {}),
    ...(ground === null ? {} : { filter: ground ? ["get", "ground"] : ["!", ["get", "ground"]] }),
    layout: {
      "icon-image": AIRCRAFT_IMAGE,
      "icon-rotate": ["get", "track"],
      "icon-rotation-alignment": "map",
      "icon-pitch-alignment": "map",
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
      "icon-size": sizeByZoom(selected ? SELECTED_AIRCRAFT_SIZES : AIRCRAFT_SIZES),
    },
    paint: {
      "icon-color": selected ? palette.selected : palette.aircraft,
      "icon-halo-color": palette.aircraftHalo,
      "icon-halo-width": selected ? 1.6 : 1.2,
    },
  };
}

export function liveMapLayers(theme: BasemapTheme, withText: boolean): LayerSpecification[] {
  const palette = PALETTES[theme];
  const airportLayers: LayerSpecification[] = [
    {
      id: AIRPORT_CLUSTER_LAYER,
      type: "circle",
      source: AIRPORT_SOURCE,
      filter: ["has", "point_count"],
      paint: {
        "circle-color": palette.clusterFill,
        "circle-radius": 13,
        "circle-stroke-color": palette.clusterStroke,
        "circle-stroke-width": 1,
      },
    },
    {
      id: AIRPORT_POINT_LAYER,
      type: "circle",
      source: AIRPORT_SOURCE,
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-color": palette.airportFill,
        "circle-radius": 4.5,
        "circle-stroke-color": palette.airportStroke,
        "circle-stroke-width": 1.5,
      },
    },
    {
      id: AIRPORT_SELECTED_LAYER,
      type: "circle",
      source: SELECTED_AIRPORT_SOURCE,
      paint: {
        "circle-color": "rgba(0,0,0,0)",
        "circle-radius": 9,
        "circle-stroke-color": palette.selected,
        "circle-stroke-width": 2,
      },
    },
  ];
  const airportLabelLayers: LayerSpecification[] = withText
    ? [
        {
          id: AIRPORT_LABEL_LAYER,
          type: "symbol",
          source: AIRPORT_SOURCE,
          filter: ["!", ["has", "point_count"]],
          layout: {
            "text-field": ["get", "icao"],
            "text-font": ["noto_sans_regular"],
            "text-size": 12,
            "text-offset": [0, 1.1],
            "text-anchor": "top",
          },
          paint: { "text-color": palette.airportText, "text-halo-color": palette.airportHalo, "text-halo-width": 1.5 },
        },
      ]
    : [];
  const clusterCountLayers: LayerSpecification[] = withText
    ? [
        {
          id: AIRPORT_CLUSTER_COUNT_LAYER,
          type: "symbol",
          source: AIRPORT_SOURCE,
          filter: ["has", "point_count"],
          layout: {
            "text-field": ["get", "point_count_abbreviated"],
            "text-font": ["noto_sans_bold"],
            "text-size": 12,
            "text-allow-overlap": true,
          },
          paint: { "text-color": palette.clusterText, "text-halo-color": palette.clusterFill, "text-halo-width": 2 },
        },
      ]
    : [];

  const trackLayer: LayerSpecification = {
    id: TRACK_SELECTED_LAYER,
    type: "line",
    source: SELECTED_TRACK_SOURCE,
    layout: { "line-join": "round", "line-cap": "round" },
    paint: { "line-color": palette.selected, "line-width": 2.5, "line-opacity": 0.9 },
  };

  return [
    ...airportLayers,
    ...airportLabelLayers,
    trackLayer,
    aircraftLayer(AIRCRAFT_GROUND_LAYER, AIRCRAFT_SOURCE, palette, true),
    aircraftLayer(AIRCRAFT_AIR_LAYER, AIRCRAFT_SOURCE, palette, false),
    ...clusterCountLayers,
    aircraftLayer(AIRCRAFT_SELECTED_LAYER, SELECTED_AIRCRAFT_SOURCE, palette, null),
  ];
}

export function liveMapStyle(basemap: GlobeStyle, projection: MapProjection): GlobeStyle {
  return { ...composeGlobeStyle(basemap, { sources: {}, layers: [] }), projection: { type: projection } };
}

export function hasTextGlyphs(style: GlobeStyle): boolean {
  return style.glyphs !== undefined;
}
