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

// No fin is drawn for Breeze, so its chip names it by its code alone
const breezeAirways: HistoryOperator = {
  id: "8e2b6c41-0d3f-4a59-b7e2-5c19f04a6d27",
  icaoCode: "MXY",
  iataCode: "MX",
  shortName: "Breeze Airways",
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
    id: "history-mx412",
    route: "short",
    flightNumber: "MX412",
    operator: breezeAirways,
    offBlock: "2026-11-24T15:05:00Z",
    blockMinutes: 81,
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

const LONG_HISTORY_DAYS_APART = 4;

// Forty flights a few days apart over five months, the six legs again and again, for a list longer than its panel
export const LONG_HISTORY_FLIGHTS: HistoryFlight[] = Array.from({ length: 40 }, (_, index) => {
  const leg = LEGS[index % LEGS.length];
  const offBlock = new Date(Date.parse("2026-12-14T10:05:00Z") - index * LONG_HISTORY_DAYS_APART * 86_400_000);
  return toHistoryFlight(
    historyEntry({ ...leg, id: `history-long-${index + 1}`, offBlock: offBlock.toISOString() }),
    new Set(),
  );
});
