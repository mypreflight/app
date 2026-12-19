import type { LatLngTuple } from "leaflet";
import type { HistoryAirport, HistoryFlight } from "~/features/flight/model/flightHistory.model";
import {
  HISTORY_HIT_LAYER,
  type HistoryOverviewSources,
  type HistoryTracks,
} from "~/features/flight/model/historyOverview.model";
import { unwrapAcrossAntimeridian } from "~/shared/lib/antimeridian";
import { type GlobeLine, lineSource, pointSource } from "~/shared/lib/globeStyle";

function airportPosition(airport: HistoryAirport): LatLngTuple {
  return [airport.location.latitude, airport.location.longitude];
}

// The outline the API keeps of the path flown, or nothing when no path was recorded: a straight line between the
// airports would read as a route the pilot never flew
export function historyTrack(flight: HistoryFlight): LatLngTuple[] | null {
  return flight.path !== null && flight.path.length > 1 ? unwrapAcrossAntimeridian(flight.path) : null;
}

export function historyTracks(flights: HistoryFlight[]): HistoryTracks {
  return new Map(
    flights.flatMap((flight) => {
      const track = historyTrack(flight);
      return track === null ? [] : [[flight.id, track] as const];
    }),
  );
}

export function historyAirports(flights: HistoryFlight[]): ReadonlyMap<string, HistoryAirport> {
  const airports = new Map<string, HistoryAirport>();

  for (const flight of flights) {
    airports.set(flight.departureAirport.id, flight.departureAirport);
    airports.set(flight.destinationAirport.id, flight.destinationAirport);
  }

  return airports;
}

// The flights the globe draws: those shown whose rows the list has in view, if a path was recorded for them
export function historyDrawnFlights(
  flights: HistoryFlight[],
  tracks: HistoryTracks,
  shownIds: ReadonlySet<string>,
  inViewIds: ReadonlySet<string>,
): HistoryFlight[] {
  return flights.filter((flight) => shownIds.has(flight.id) && inViewIds.has(flight.id) && tracks.has(flight.id));
}

// The grey lines of the flights drawn, a dot at each of their airports, and the wide lines a pointer finds them by
export function historyOverviewSources(drawn: HistoryFlight[], tracks: HistoryTracks): HistoryOverviewSources {
  const lines = drawn.flatMap((flight): GlobeLine[] => {
    const path = tracks.get(flight.id);
    return path === undefined ? [] : [{ path, properties: { id: flight.id } }];
  });

  return {
    "history-flown": lineSource(lines),
    "history-airports": pointSource(
      [...historyAirports(drawn).values()].map((airport) => ({ position: airportPosition(airport) })),
    ),
    [HISTORY_HIT_LAYER]: lineSource(lines),
  };
}

export function historyActiveSources(track: LatLngTuple[] | undefined): HistoryOverviewSources {
  return { "history-active-flown": lineSource(track === undefined ? [] : [{ path: track }]) };
}

export function historyOverviewPoints(flights: HistoryFlight[]): LatLngTuple[] {
  return [...historyAirports(flights).values()].map(airportPosition);
}

export function historyFlightPoints(flight: HistoryFlight, track: LatLngTuple[] | undefined): LatLngTuple[] {
  const lastPoint = track?.at(-1);

  return [
    airportPosition(flight.departureAirport),
    airportPosition(flight.destinationAirport),
    ...(lastPoint === undefined ? [] : [lastPoint]),
  ];
}
