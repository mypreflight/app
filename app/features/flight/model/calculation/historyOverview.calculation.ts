import type { LatLngTuple } from "leaflet";
import type { Airport } from "~/features/airport";
import { airportRoute } from "~/features/flight/model/calculation/flightMapBounds.calculation";
import type { Flight, FlightPathElement } from "~/features/flight/model/flight.model";
import {
  HISTORY_HIT_LAYER,
  type HistoryOverviewSources,
  type HistoryTrack,
  type HistoryTracks,
} from "~/features/flight/model/historyOverview.model";
import { unwrapAcrossAntimeridian } from "~/shared/lib/antimeridian";
import { type GlobeLine, lineSource, pointSource } from "~/shared/lib/globeStyle";

const MIN_STEP_DEGREES = 0.04;

function airportPosition(airport: Airport): LatLngTuple {
  return [airport.location.latitude, airport.location.longitude];
}

export function thinTrack(path: FlightPathElement[]): LatLngTuple[] {
  const kept: LatLngTuple[] = [];

  for (const point of path) {
    const position: LatLngTuple = [point.latitude, point.longitude];
    const last = kept.at(-1);

    if (last === undefined) {
      kept.push(position);
      continue;
    }

    const latitudeStep = position[0] - last[0];
    const longitudeStep = (position[1] - last[1]) * Math.cos((last[0] * Math.PI) / 180);

    if (Math.hypot(latitudeStep, longitudeStep) >= MIN_STEP_DEGREES) {
      kept.push(position);
    }
  }

  const final = path.at(-1);
  if (final !== undefined && kept.length > 1) {
    kept[kept.length - 1] = [final.latitude, final.longitude];
  }

  return unwrapAcrossAntimeridian(kept);
}

export function historyTrack(flight: Flight, path: FlightPathElement[] | null): HistoryTrack {
  const flown = path === null ? [] : thinTrack(path);

  if (flown.length > 1) {
    return { kind: "flown", path: flown };
  }

  return { kind: "planned", path: airportRoute(flight.departureAirport, flight.destinationAirport) };
}

function linesOf(tracks: HistoryTracks, kind: HistoryTrack["kind"]): GlobeLine[] {
  return [...tracks]
    .filter(([, track]) => track.kind === kind)
    .map(([id, track]) => ({ path: track.path, properties: { id } }));
}

function airportsOf(flights: Flight[]): Airport[] {
  const airports = new Map<string, Airport>();

  for (const flight of flights) {
    airports.set(flight.departureAirport.id, flight.departureAirport);
    airports.set(flight.destinationAirport.id, flight.destinationAirport);
  }

  return [...airports.values()];
}

export function historyOverviewSources(flights: Flight[], tracks: HistoryTracks): HistoryOverviewSources {
  return {
    "history-flown": lineSource(linesOf(tracks, "flown")),
    "history-planned": lineSource(linesOf(tracks, "planned")),
    "history-airports": pointSource(airportsOf(flights).map((airport) => ({ position: airportPosition(airport) }))),
    [HISTORY_HIT_LAYER]: lineSource([...linesOf(tracks, "flown"), ...linesOf(tracks, "planned")]),
  };
}

export function historyActiveSources(track: HistoryTrack | undefined): HistoryOverviewSources {
  return {
    "history-active-flown": lineSource(track?.kind === "flown" ? [{ path: track.path }] : []),
    "history-active-planned": lineSource(track?.kind === "planned" ? [{ path: track.path }] : []),
  };
}

export function historyOverviewPoints(flights: Flight[]): LatLngTuple[] {
  return airportsOf(flights).map(airportPosition);
}

export function historyFlightPoints(flight: Flight, track: HistoryTrack | undefined): LatLngTuple[] {
  const lastPoint = track?.kind === "flown" ? track.path.at(-1) : undefined;

  return [
    airportPosition(flight.departureAirport),
    airportPosition(flight.destinationAirport),
    ...(lastPoint === undefined ? [] : [lastPoint]),
  ];
}
