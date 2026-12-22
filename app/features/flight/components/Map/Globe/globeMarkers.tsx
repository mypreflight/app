import type { LatLngTuple } from "leaflet";
import type { CSSProperties } from "react";
import ReactDOMServer from "react-dom/server";
import type { Airport } from "~/features/airport";
import { AirportHaloLabel } from "~/features/flight/components/Map/Element/AirportHaloLabel";
import {
  AIRPORT_LABELS_ZOOM_THRESHOLD,
  AIRPORT_STRUCTURE_ZOOM_THRESHOLD,
  RUNWAY_APPROACH_DETAIL_ZOOM_THRESHOLD,
  RUNWAY_DESIGNATOR_ZOOM_THRESHOLD,
  RUNWAY_ZOOM_THRESHOLD,
  TERMINAL_LABEL_ZOOM_THRESHOLD,
} from "~/features/flight/components/Map/Element/zoomThresholds";
import {
  globeZoom,
  runwayGeometry,
  terminalRing,
} from "~/features/flight/model/calculation/globeAirportOverlay.calculation";
import { calculateLastBearing } from "~/features/flight/model/calculation/smooth.calculation";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import type { GlobeAirportScene } from "~/features/flight/model/globeAirportOverlay.model";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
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

function anchoredHtml(className: string, text: string): string {
  return ReactDOMServer.renderToString(
    <div className="map-runway-anchor">
      <span className={className}>{text}</span>
    </div>,
  );
}

const FEET_PER_METRE = 3.28084;

function runwayWidthStyle(widthAtZoomZero: number): CSSProperties {
  return { "--runway-width-z0": widthAtZoomZero.toPrecision(6) } as CSSProperties;
}

function ringCentre(ring: LatLngTuple[]): LatLngTuple {
  const latitude = ring.reduce((sum, point) => sum + point[0], 0) / ring.length;
  const longitude = ring.reduce((sum, point) => sum + point[1], 0) / ring.length;
  return [latitude, longitude];
}

type AirportLayoutMarkerOptions = {
  onRunwayPick?: (runwayId: string) => void;
  onParkingPositionPick?: (parkingPositionId: string) => void;
};

export function airportLayoutGlobeMarkers(
  scenes: GlobeAirportScene[],
  { onRunwayPick, onParkingPositionPick }: AirportLayoutMarkerOptions = {},
): GlobeMarker[] {
  const markers: GlobeMarker[] = [];
  const runways = runwayGeometry(scenes);

  for (const scene of scenes) {
    for (const terminal of scene.terminals) {
      const ring = terminalRing(terminal);
      if (ring === null) continue;
      markers.push({
        id: `terminal-${terminal.id}`,
        position: ringCentre(ring),
        html: anchoredHtml("map-terminal-label", terminal.fullName),
        minZoom: globeZoom(TERMINAL_LABEL_ZOOM_THRESHOLD),
      });
    }

    for (const gate of scene.gates) {
      if (!gate.coordinates) continue;
      markers.push({
        id: `gate-${gate.id}`,
        position: [gate.coordinates.latitude, gate.coordinates.longitude],
        html: ReactDOMServer.renderToString(<span className="map-gate-chip">{gate.name}</span>),
        minZoom: globeZoom(AIRPORT_LABELS_ZOOM_THRESHOLD),
        layer: 1,
      });
    }

    for (const parkingPosition of scene.parkingPositions) {
      if (!parkingPosition.coordinates) continue;
      const selected = parkingPosition.id === scene.assignedParkingPositionId;
      const muted = scene.assignedParkingPositionId !== null && !selected;
      const pickable = onParkingPositionPick !== undefined;
      const className = [
        "map-parking",
        pickable && "map-parking--pickable",
        selected && "map-parking--assigned",
        muted && "map-parking--muted",
      ]
        .filter(Boolean)
        .join(" ");
      markers.push({
        id: `parking-${parkingPosition.id}`,
        position: [parkingPosition.coordinates.latitude, parkingPosition.coordinates.longitude],
        html: ReactDOMServer.renderToString(
          <span className={className}>
            <span className="map-parking__label">{standName(parkingPosition.name)}</span>
          </span>,
        ),
        minZoom: globeZoom(AIRPORT_LABELS_ZOOM_THRESHOLD),
        layer: selected ? 3 : 1,
        onClick: pickable ? () => onParkingPositionPick(parkingPosition.id) : undefined,
      });
    }
  }

  for (const { threshold, active, onActiveRunway, edge, course, widthAtZoomZero } of runways.designators) {
    const pickable = onRunwayPick !== undefined;
    const className = [
      "map-runway-end",
      "map-runway-end--globe",
      "map-runway-end--idle",
      pickable && "map-runway-end--pickable",
    ]
      .filter(Boolean)
      .join(" ");

    markers.push({
      id: `runway-${threshold.id}`,
      position: edge,
      html: ReactDOMServer.renderToString(
        <span className={className} style={runwayWidthStyle(widthAtZoomZero)}>
          <span className="map-runway-end__designator">{threshold.designator}</span>
          <span className="map-runway-end__course">{course}</span>
        </span>,
      ),
      heading: threshold.inbound,
      minZoom: pickable
        ? undefined
        : globeZoom(onActiveRunway ? RUNWAY_ZOOM_THRESHOLD : RUNWAY_DESIGNATOR_ZOOM_THRESHOLD),
      layer: active ? 3 : 2,
      onClick: pickable ? () => onRunwayPick(threshold.id) : undefined,
    });
  }

  for (const length of runways.lengths) {
    markers.push({
      id: `runway-length-${length.key}`,
      position: length.position,
      html: ReactDOMServer.renderToString(
        <span
          className={`map-runway-length map-runway-length--globe${length.active ? " map-runway-length--flight" : ""}`}
          style={runwayWidthStyle(length.widthAtZoomZero)}
        >
          {Math.round(length.length)}m <small>{Math.round(length.length * FEET_PER_METRE)}'</small>
        </span>,
      ),
      heading: length.bearing,
      upright: true,
      minZoom: globeZoom(RUNWAY_DESIGNATOR_ZOOM_THRESHOLD),
    });
  }

  for (const approach of runways.approaches) {
    for (const label of approach.labels) {
      markers.push({
        id: `approach-${approach.key}-${label.key}`,
        position: label.position,
        html: anchoredHtml("map-approach-label", label.text),
        heading: approach.bearing,
        upright: true,
        minZoom: globeZoom(RUNWAY_APPROACH_DETAIL_ZOOM_THRESHOLD),
      });
    }
  }

  return markers;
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
