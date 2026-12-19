import type { LatLngTuple } from "leaflet";
import { airportRoute } from "~/features/flight/model/calculation/flightMapBounds.calculation";
import type { HistoryAirport, HistoryFlight } from "~/features/flight/model/flightHistory.model";
import {
  HISTORY_HIT_LAYER,
  type HistoryOverviewSources,
  type HistoryTrack,
  type HistoryTracks,
} from "~/features/flight/model/historyOverview.model";
import { unwrapAcrossAntimeridian } from "~/shared/lib/antimeridian";
import { type GlobeLine, lineSource, pointSource } from "~/shared/lib/globeStyle";

function airportPosition(airport: HistoryAirport): LatLngTuple {
  return [airport.location.latitude, airport.location.longitude];
}

// The outline the API keeps of the path flown, or the great circle, dashed, when nothing was recorded
export function historyTrack(flight: HistoryFlight): HistoryTrack {
  if (flight.path !== null && flight.path.length > 1) {
    return { kind: "flown", path: unwrapAcrossAntimeridian(flight.path) };
  }

  return { kind: "planned", path: airportRoute(flight.departureAirport, flight.destinationAirport) };
}

export function historyTracks(flights: HistoryFlight[]): HistoryTracks {
  return new Map(flights.map((flight) => [flight.id, historyTrack(flight)]));
}

function linesOf(tracks: HistoryTracks, ids: ReadonlySet<string>, kind: HistoryTrack["kind"]): GlobeLine[] {
  return [...tracks]
    .filter(([id, track]) => ids.has(id) && track.kind === kind)
    .map(([id, track]) => ({ path: track.path, properties: { id } }));
}

export function historyAirports(flights: HistoryFlight[]): ReadonlyMap<string, HistoryAirport> {
  const airports = new Map<string, HistoryAirport>();

  for (const flight of flights) {
    airports.set(flight.departureAirport.id, flight.departureAirport);
    airports.set(flight.destinationAirport.id, flight.destinationAirport);
  }

  return airports;
}

export function historyAirportIds(flights: HistoryFlight[]): ReadonlySet<string> {
  return new Set(historyAirports(flights).keys());
}

export function historyOverviewSources(
  tracks: HistoryTracks,
  airports: ReadonlyMap<string, HistoryAirport>,
  flightIds: ReadonlySet<string>,
  airportIds: ReadonlySet<string>,
): HistoryOverviewSources {
  const lines = [...linesOf(tracks, flightIds, "flown"), ...linesOf(tracks, flightIds, "planned")];

  return {
    "history-flown": lineSource(linesOf(tracks, flightIds, "flown")),
    "history-planned": lineSource(linesOf(tracks, flightIds, "planned")),
    "history-airports": pointSource(
      [...airportIds].flatMap((id) => {
        const airport = airports.get(id);
        return airport === undefined ? [] : [{ position: airportPosition(airport) }];
      }),
    ),
    [HISTORY_HIT_LAYER]: lineSource(lines),
  };
}

export function historyActiveSources(track: HistoryTrack | undefined): HistoryOverviewSources {
  return {
    "history-active-flown": lineSource(track?.kind === "flown" ? [{ path: track.path }] : []),
    "history-active-planned": lineSource(track?.kind === "planned" ? [{ path: track.path }] : []),
  };
}

export function historyOverviewPoints(flights: HistoryFlight[]): LatLngTuple[] {
  return [...historyAirports(flights).values()].map(airportPosition);
}

export function historyFlightPoints(flight: HistoryFlight, track: HistoryTrack | undefined): LatLngTuple[] {
  const lastPoint = track?.kind === "flown" ? track.path.at(-1) : undefined;

  return [
    airportPosition(flight.departureAirport),
    airportPosition(flight.destinationAirport),
    ...(lastPoint === undefined ? [] : [lastPoint]),
  ];
}
