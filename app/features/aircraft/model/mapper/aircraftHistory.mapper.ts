import {
  AIRCRAFT_HISTORY_AIRLINE_PARAM,
  AIRCRAFT_HISTORY_QUERY_PARAM,
  type AircraftHistoryAirline,
  type AircraftHistoryEntry,
  type AircraftHistoryFilter,
  type AircraftHistoryFlight,
  type AircraftWhereabouts,
  AircraftWhereaboutsKind,
  type ApiAircraftHistoryEntry,
  type ApiAircraftHistoryFlight,
} from "~/features/aircraft/model/aircraftHistory.model";
import {
  aircraftRoutes,
  aircraftWhereabouts,
  firstFlown,
  lastFlown,
  totalBlockMinutes,
} from "~/features/aircraft/model/calculation/aircraftHistory.calculation";
import { toDateOrNull } from "~/shared/lib/date";
import { durationMinutes, formatDuration } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

export function toAircraftHistoryFlight(flight: ApiAircraftHistoryFlight): AircraftHistoryFlight {
  const offBlock = toDateOrNull(flight.actualOffBlockTime);
  const onBlock = toDateOrNull(flight.actualOnBlockTime);

  return {
    id: flight.id,
    flightNumber: flight.flightNumber,
    departureAirport: flight.departureAirport,
    destinationAirport: flight.destinationAirport,
    landingAirport: flight.landingAirport,
    offBlock,
    onBlock,
    blockMinutes: offBlock === null || onBlock === null ? null : durationMinutes(offBlock, onBlock),
  };
}

export function toAircraftHistoryEntry(entry: ApiAircraftHistoryEntry): AircraftHistoryEntry {
  const flights = entry.flights.map(toAircraftHistoryFlight);

  return {
    id: entry.id,
    registration: entry.registration,
    airframe: entry.airframe,
    livery: entry.livery,
    isConfirmed: entry.isConfirmed,
    operator: entry.operator,
    lastAirport: entry.lastAirport,
    flights,
    blockMinutes: totalBlockMinutes(flights),
    firstFlown: firstFlown(flights),
    lastFlown: lastFlown(flights),
    routes: aircraftRoutes(flights),
    whereabouts: aircraftWhereabouts(entry.lastAirport, flights),
  };
}

export function aircraftHistoryFilterFromSearch(params: URLSearchParams): AircraftHistoryFilter {
  const airline = params.get(AIRCRAFT_HISTORY_AIRLINE_PARAM)?.trim() ?? "";

  return {
    query: params.get(AIRCRAFT_HISTORY_QUERY_PARAM) ?? "",
    airline: airline === "" ? null : airline.toUpperCase(),
  };
}

export function aircraftHistorySearch(filter: AircraftHistoryFilter): URLSearchParams {
  const params = new URLSearchParams();

  if (filter.query !== "") {
    params.set(AIRCRAFT_HISTORY_QUERY_PARAM, filter.query);
  }

  if (filter.airline !== null) {
    params.set(AIRCRAFT_HISTORY_AIRLINE_PARAM, filter.airline.toLowerCase());
  }

  return params;
}

export function aircraftHistoryPath(aircraftId: string): string {
  return `/aircraft-history/${aircraftId}`;
}

export function withYouState(flight: AircraftHistoryFlight): string {
  return flight.offBlock === null ? "Checked in" : "Flying now";
}

export function whereaboutsSummary(whereabouts: AircraftWhereabouts): string {
  switch (whereabouts.kind) {
    case AircraftWhereaboutsKind.WithYou:
      return `With you on ${whereabouts.flight.flightNumber}, ${withYouState(whereabouts.flight).toLowerCase()}.`;
    case AircraftWhereaboutsKind.WhereYouLeftIt:
      return `Now at ${whereabouts.airport.name}, where you left it.`;
    case AircraftWhereaboutsKind.Moved:
      return `Now at ${whereabouts.airport.name}. You left it at ${whereabouts.leftAt.name}${
        whereabouts.leftOn === null ? "" : ` on ${dateToIcaoDate(whereabouts.leftOn)}`
      }.`;
    case AircraftWhereaboutsKind.Unknown:
      return whereabouts.leftAt === null
        ? "Location not recorded."
        : `Location not recorded. You left it at ${whereabouts.leftAt.name}.`;
  }
}

function counted(count: number, one: string, many: string): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}

export function airlineSummary(airline: AircraftHistoryAirline): string {
  return [
    counted(airline.aircraft.length, "airframe", "airframes"),
    counted(airline.flights, "flight", "flights"),
    ...(airline.blockMinutes === 0 ? [] : [formatDuration(airline.blockMinutes)]),
  ].join(" · ");
}
