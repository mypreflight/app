import type { LatLngTuple } from "leaflet";
import type { AircraftHistoryRoute } from "~/features/aircraft/model/aircraftHistory.model";
import type { HistoryAirport } from "~/features/flight/model/flightHistory.model";
import { type GlobeOverlay, lineSource } from "~/shared/lib/globeStyle";
import { greatCirclePath } from "~/shared/lib/greatCircle";
import { FLIGHT_COLOR } from "~/shared/lib/mapColors";

const ROUTES_SOURCE = "aircraft-routes";

function positionOf(airport: HistoryAirport): LatLngTuple {
  return [airport.location.latitude, airport.location.longitude];
}

export function aircraftRoutesOverlay(routes: AircraftHistoryRoute[]): GlobeOverlay {
  return {
    sources: {
      [ROUTES_SOURCE]: lineSource(
        routes.map((route) => ({ path: greatCirclePath([positionOf(route.from), positionOf(route.to)]) })),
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
    ],
  };
}

export function aircraftRoutesPoints(routes: AircraftHistoryRoute[]): LatLngTuple[] {
  return routes.flatMap((route) => [positionOf(route.from), positionOf(route.to)]);
}
