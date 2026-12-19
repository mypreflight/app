import {
  type AircraftHistoryAirline,
  type AircraftHistoryEntry,
  type AircraftHistoryFilter,
  type AircraftHistoryFlight,
  type AircraftHistoryRoute,
  type AircraftHistoryTotals,
  type AircraftWhereabouts,
  AircraftWhereaboutsKind,
} from "~/features/aircraft/model/aircraftHistory.model";
import type { HistoryAirport, HistoryOperator } from "~/features/flight/model/flightHistory.model";
import { foldForSearch } from "~/shared/lib/textFilter";

export function totalBlockMinutes(flights: AircraftHistoryFlight[]): number {
  return flights.reduce((total, flight) => total + (flight.blockMinutes ?? 0), 0);
}

function offBlockTimes(flights: AircraftHistoryFlight[]): number[] {
  return flights.flatMap((flight) => (flight.offBlock === null ? [] : [flight.offBlock.getTime()]));
}

export function firstFlown(flights: AircraftHistoryFlight[]): Date | null {
  const times = offBlockTimes(flights);
  return times.length === 0 ? null : new Date(Math.min(...times));
}

export function lastFlown(flights: AircraftHistoryFlight[]): Date | null {
  const times = offBlockTimes(flights);
  return times.length === 0 ? null : new Date(Math.max(...times));
}

export function flownOnOneDay(first: Date | null, last: Date | null): boolean {
  return first !== null && last !== null && first.toISOString().slice(0, 10) === last.toISOString().slice(0, 10);
}

export function arrivalOf(flight: AircraftHistoryFlight): HistoryAirport {
  return flight.landingAirport ?? flight.destinationAirport;
}

export function isDiverted(flight: AircraftHistoryFlight): boolean {
  return flight.landingAirport !== null && flight.landingAirport.id !== flight.destinationAirport.id;
}

export function aircraftRoutes(flights: AircraftHistoryFlight[]): AircraftHistoryRoute[] {
  const routes = new Map<string, AircraftHistoryRoute>();

  for (const flight of flights) {
    const to = arrivalOf(flight);
    const key = `${flight.departureAirport.id}-${to.id}`;
    const route = routes.get(key);

    if (route) {
      route.flights += 1;
    } else {
      routes.set(key, { key, from: flight.departureAirport, to, flights: 1 });
    }
  }

  return [...routes.values()];
}

export function aircraftWhereabouts(
  lastAirport: HistoryAirport | null,
  flights: AircraftHistoryFlight[],
): AircraftWhereabouts {
  const latest = flights[0];

  if (latest !== undefined && latest.landingAirport === null) {
    return { kind: AircraftWhereaboutsKind.WithYou, flight: latest };
  }

  const leftAt = latest?.landingAirport ?? null;

  if (lastAirport === null) {
    return { kind: AircraftWhereaboutsKind.Unknown, leftAt };
  }

  if (leftAt === null || leftAt.id === lastAirport.id) {
    return { kind: AircraftWhereaboutsKind.WhereYouLeftIt, airport: lastAirport };
  }

  return { kind: AircraftWhereaboutsKind.Moved, airport: lastAirport, leftAt, leftOn: latest?.onBlock ?? null };
}

function searchableText(entry: AircraftHistoryEntry): string {
  const airports = entry.flights.flatMap((flight) => [flight.departureAirport, arrivalOf(flight)]);

  return foldForSearch(
    [
      entry.registration,
      entry.registration.replaceAll("-", ""),
      entry.airframe.type,
      entry.airframe.iataType,
      entry.airframe.name,
      entry.livery,
      entry.operator.shortName,
      entry.operator.iataCode,
      entry.operator.icaoCode,
      ...entry.flights.map((flight) => flight.flightNumber),
      ...airports.flatMap((airport) => [airport.iataCode, airport.icaoCode, airport.name, airport.city.name]),
    ].join(" "),
  );
}

export function isAircraftHistoryFiltered(filter: AircraftHistoryFilter): boolean {
  return filter.airline !== null || filter.query.trim() !== "";
}

export function filterAircraftHistory(
  entries: AircraftHistoryEntry[],
  filter: AircraftHistoryFilter,
): AircraftHistoryEntry[] {
  const words = foldForSearch(filter.query).split(/\s+/).filter(Boolean);
  const airline = filter.airline?.toUpperCase() ?? null;

  return entries.filter((entry) => {
    if (airline !== null && entry.operator.icaoCode !== airline) return false;
    if (words.length === 0) return true;
    const text = searchableText(entry);
    return words.every((word) => text.includes(word));
  });
}

export function aircraftHistoryOperators(entries: AircraftHistoryEntry[]): HistoryOperator[] {
  const operators = new Map<string, HistoryOperator>();

  for (const entry of entries) {
    operators.set(entry.operator.id, entry.operator);
  }

  return [...operators.values()].sort(
    (a, b) => a.iataCode.localeCompare(b.iataCode) || a.shortName.localeCompare(b.shortName),
  );
}

export function aircraftHistoryAirlines(entries: AircraftHistoryEntry[]): AircraftHistoryAirline[] {
  const airlines = new Map<string, AircraftHistoryAirline>();

  for (const entry of entries) {
    const airline = airlines.get(entry.operator.id) ?? {
      operator: entry.operator,
      aircraft: [],
      flights: 0,
      blockMinutes: 0,
    };
    airline.aircraft.push(entry);
    airline.flights += entry.flights.length;
    airline.blockMinutes += entry.blockMinutes;
    airlines.set(entry.operator.id, airline);
  }

  return [...airlines.values()];
}

export function aircraftHistoryTotals(entries: AircraftHistoryEntry[]): AircraftHistoryTotals {
  return {
    airframes: entries.length,
    types: new Set(entries.map((entry) => entry.airframe.type)).size,
    airlines: new Set(entries.map((entry) => entry.operator.id)).size,
    blockMinutes: entries.reduce((total, entry) => total + entry.blockMinutes, 0),
  };
}

export function routeAirports(routes: AircraftHistoryRoute[]): HistoryAirport[] {
  const airports = new Map<string, HistoryAirport>();

  for (const route of routes) {
    airports.set(route.from.id, route.from);
    airports.set(route.to.id, route.to);
  }

  return [...airports.values()];
}
