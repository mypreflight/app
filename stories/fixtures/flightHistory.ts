import type { LatLngTuple } from "leaflet";
import { type Flight, FlightStatus } from "~/features/flight";
import type { ApiHistoryFlight, HistoryFlight, HistoryOperator } from "~/features/flight/model/flightHistory.model";
import { toHistoryFlight } from "~/features/flight/model/mapper/flightHistory.mapper";
import { americanAirlines } from "./fleet";
import { flightFixture, flownTrack, type RouteFixture } from "./flights";
import { lufthansa } from "./operators";

const cathayPacific: HistoryOperator = {
  id: "3c9d1f2e-5a7b-4e6d-8f10-2b4c6d8e0a13",
  icaoCode: "CPA",
  iataCode: "CX",
  shortName: "Cathay Pacific",
  logoUrl: null,
};

type Leg = {
  id: string;
  route: RouteFixture;
  flightNumber: string;
  operator: HistoryOperator;
  offBlock: string;
  blockMinutes: number;
  reversed?: boolean;
  recorded?: boolean;
};

// The path flown as the API outlines it: a point in every few, as [latitude, longitude]
function outline(flight: Flight): LatLngTuple[] {
  return flownTrack(flight)
    .filter((_, index, path) => index % 4 === 0 || index === path.length - 1)
    .map((point): LatLngTuple => [point.latitude, point.longitude]);
}

function historyEntry({
  id,
  route,
  flightNumber,
  operator,
  offBlock,
  blockMinutes,
  reversed = false,
  recorded = true,
}: Leg): ApiHistoryFlight {
  const flight = flightFixture({ route, status: FlightStatus.Closed });
  const path = recorded ? outline(flight) : null;
  const [departureAirport, destinationAirport] = reversed
    ? [flight.destinationAirport, flight.departureAirport]
    : [flight.departureAirport, flight.destinationAirport];
  const offBlockTime = new Date(offBlock);

  return {
    id,
    flightNumber,
    operator,
    departureAirport,
    destinationAirport,
    actualOffBlockTime: offBlockTime.toISOString(),
    actualOnBlockTime: new Date(offBlockTime.getTime() + blockMinutes * 60_000).toISOString(),
    path: reversed && path !== null ? [...path].reverse() : path,
  };
}

const LEGS: Leg[] = [
  {
    id: "history-lh400",
    route: "longHaul",
    flightNumber: "LH400",
    operator: lufthansa,
    offBlock: "2026-12-14T10:05:00Z",
    blockMinutes: 541,
  },
  {
    id: "history-aa4905",
    route: "short",
    flightNumber: "AA4905",
    operator: americanAirlines,
    offBlock: "2026-12-09T13:20:00Z",
    blockMinutes: 78,
  },
  {
    id: "history-aa4906",
    route: "short",
    flightNumber: "AA4906",
    operator: americanAirlines,
    offBlock: "2026-12-08T17:45:00Z",
    blockMinutes: 84,
    reversed: true,
  },
  {
    id: "history-cx845",
    route: "polar",
    flightNumber: "CX845",
    operator: cathayPacific,
    offBlock: "2026-11-28T01:10:00Z",
    blockMinutes: 958,
    recorded: false,
  },
  {
    id: "history-lh401",
    route: "longHaul",
    flightNumber: "LH401",
    operator: lufthansa,
    offBlock: "2026-11-20T18:30:00Z",
    blockMinutes: 468,
    reversed: true,
  },
];

export const HISTORY_ENTRIES: ApiHistoryFlight[] = LEGS.map(historyEntry);

// The pilot's postcards for New York and Frankfurt name their first landings
const FIRST_LANDINGS: ReadonlySet<string> = new Set(["history-lh400", "history-lh401"]);

export const HISTORY_FLIGHTS: HistoryFlight[] = HISTORY_ENTRIES.map((entry) => toHistoryFlight(entry, FIRST_LANDINGS));
