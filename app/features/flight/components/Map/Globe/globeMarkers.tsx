import type { LatLngTuple } from "leaflet";
import ReactDOMServer from "react-dom/server";
import type { Airport } from "~/features/airport";
import { AirportHaloLabel } from "~/features/flight/components/Map/Element/AirportHaloLabel";
import {
  AIRPORT_STRUCTURE_ZOOM_THRESHOLD,
  RUNWAY_ZOOM_THRESHOLD,
} from "~/features/flight/components/Map/Element/zoomThresholds";
import { globeZoom } from "~/features/flight/model/calculation/globeAirportOverlay.calculation";
import { calculateLastBearing } from "~/features/flight/model/calculation/smooth.calculation";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import type { Position } from "~/shared/models/geo";
import type { GlobeMarker } from "~/shared/ui/Globe/GlobeMap";

function AircraftGlyph() {
  return (
    <div className="size-9 -translate-x-1/2 -translate-y-1/2">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        className="map-aircraft-icon size-9"
        role="img"
        aria-label="Aircraft"
      >
        <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
      </svg>
    </div>
  );
}

export function airportGlobeMarkers(
  airport: Pick<Airport, "id" | "iataCode" | "name" | "location">,
  variant: "primary" | "diversion" = "primary",
): GlobeMarker[] {
  const position: LatLngTuple = [airport.location.latitude, airport.location.longitude];
  const structure = globeZoom(AIRPORT_STRUCTURE_ZOOM_THRESHOLD);
  const runways = globeZoom(RUNWAY_ZOOM_THRESHOLD);
  const label = (expanded: boolean) =>
    ReactDOMServer.renderToString(<AirportHaloLabel airport={airport} variant={variant} expanded={expanded} />);

  return [
    { id: `airport-${variant}-${airport.id}-far`, position, html: label(false), maxZoom: structure, layer: 3 },
    {
      id: `airport-${variant}-${airport.id}-structure`,
      position,
      html: label(true),
      minZoom: structure,
      maxZoom: runways,
      layer: 3,
    },
    { id: `airport-${variant}-${airport.id}-near`, position, html: label(false), minZoom: runways, layer: 3 },
  ];
}

export function aircraftGlobeMarker(path: FlightPathElement[]): GlobeMarker | null {
  const lastPoint = path.at(-1);

  if (lastPoint === undefined) {
    return null;
  }

  const positions = path.map((point): Position => [point.latitude, point.longitude]);

  return {
    id: "aircraft",
    position: [lastPoint.latitude, lastPoint.longitude],
    html: ReactDOMServer.renderToString(<AircraftGlyph />),
    heading: lastPoint.track ?? calculateLastBearing(positions),
    layer: 10,
  };
}

export function aircraftLabelGlobeMarker(path: FlightPathElement[], labelHtml: string): GlobeMarker | null {
  const lastPoint = path.at(-1);

  if (lastPoint === undefined) {
    return null;
  }

  return {
    id: "aircraft-label",
    position: [lastPoint.latitude, lastPoint.longitude],
    html: `<div class="map-aircraft-label map-aircraft-label--globe">${labelHtml}</div>`,
    layer: 10,
  };
}
