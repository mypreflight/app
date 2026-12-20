import type { LatLngTuple } from "leaflet";
import type { AircraftHistoryRoute } from "~/features/aircraft/model/aircraftHistory.model";
import { routeAirports } from "~/features/aircraft/model/calculation/aircraftHistory.calculation";
import type { HistoryAirport } from "~/features/flight/model/flightHistory.model";
import { type GlobeOverlay, lineSource, pointSource } from "~/shared/lib/globeStyle";
import { greatCirclePath } from "~/shared/lib/greatCircle";
import { FLIGHT_COLOR } from "~/shared/lib/mapColors";
import type { BasemapTheme } from "~/shared/lib/versatilesBasemap";

const ROUTES_SOURCE = "aircraft-routes";
const AIRPORTS_SOURCE = "aircraft-routes-airports";

const PALETTE = {
  light: { dot: "#4338ca", code: "#312e81", halo: "#ffffff" },
  dark: { dot: "#a5b4fc", code: "#e0e7ff", halo: "#111827" },
} as const;

function positionOf(airport: HistoryAirport): LatLngTuple {
  return [airport.location.latitude, airport.location.longitude];
}

export function aircraftRoutesOverlay(routes: AircraftHistoryRoute[], theme: BasemapTheme): GlobeOverlay {
  const palette = PALETTE[theme];

  return {
    sources: {
      [ROUTES_SOURCE]: lineSource(
        routes.map((route) => ({ path: greatCirclePath([positionOf(route.from), positionOf(route.to)]) })),
      ),
      [AIRPORTS_SOURCE]: pointSource(
        routeAirports(routes).map((airport) => ({
          position: positionOf(airport),
          properties: { code: airport.iataCode },
        })),
      ),
    },
    layers: [
      {
        id: ROUTES_SOURCE,
        type: "line",
        source: ROUTES_SOURCE,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": FLIGHT_COLOR, "line-width": 2, "line-opacity": 0.9 },
      },
      {
        id: `${AIRPORTS_SOURCE}-dot`,
        type: "circle",
        source: AIRPORTS_SOURCE,
        paint: {
          "circle-radius": 3,
          "circle-color": palette.dot,
          "circle-stroke-color": palette.halo,
          "circle-stroke-width": 1.5,
        },
      },
      {
        id: `${AIRPORTS_SOURCE}-code`,
        type: "symbol",
        source: AIRPORTS_SOURCE,
        layout: {
          "text-field": ["get", "code"],
          "text-font": ["noto_sans_bold"],
          "text-size": 12,
          "text-letter-spacing": 0.05,
          "text-variable-anchor": ["left", "right", "top", "bottom"],
          "text-radial-offset": 0.7,
          "text-justify": "auto",
          "text-allow-overlap": false,
          "text-ignore-placement": false,
        },
        paint: {
          "text-color": palette.code,
          "text-halo-color": palette.halo,
          "text-halo-width": 2,
        },
      },
    ],
  };
}

export function aircraftRoutesPoints(routes: AircraftHistoryRoute[]): LatLngTuple[] {
  return routes.flatMap((route) => [positionOf(route.from), positionOf(route.to)]);
}
