import type { Airport } from "~/features/airport";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { AirportRecords } from "~/features/airport-map/model/airportMap.model";
import { toAirportMap } from "~/features/airport-map/model/mapper/airportMap.mapper";
import { FlightServiceType, FlightStatus } from "~/features/flight/model/flight.model";
import type { Gate } from "~/features/gate";
import { NO_GROUND_DETAIL } from "~/features/ground-detail/model/groundDetail.model";
import {
  type AirportLayout,
  AirportLayoutState,
  type LiveFlight,
  type LiveFlightDetail,
  LiveFlightDetailState,
  type LiveFlightOperator,
  type RecentFlight,
} from "~/features/live-map/model/liveMap.model";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import type { Terminal } from "~/features/terminal";
import { flightFixture, recordedTrack } from "./flights";
import { frankfurt } from "./frankfurt";
import frankfurtLayoutData from "./frankfurt-layout.json";
import { warsawAirport, warsawMap, warsawRecords } from "./warsawAirportMap";

export const LIVE_AIRPORTS: AirportMarker[] = [
  {
    id: "523b2d2f-9b60-405a-bd5a-90eed1b58e9a",
    icaoCode: "BIKF",
    iataCode: "KEF",
    name: "Reykjavik Keflavik",
    city: { id: "bb33c063-d0c3-4468-98ce-a048a78f409a", name: "Reykjavik" },
    country: { code: "IS", name: "Iceland" },
    timezone: "Atlantic/Reykjavik",
    location: { latitude: 63.985, longitude: -22.6056 },
  },
  {
    id: "8b47e2d1-3f96-4c58-b0a7-6d2e9f1c4a83",
    icaoCode: "CYQX",
    iataCode: "YQX",
    name: "Gander Intl",
    city: { id: "7d1b4f96-2a58-4c67-b3e9-8f5c1a7d2e64", name: "Gander" },
    country: { code: "CA", name: "Canada" },
    timezone: "America/St_Johns",
    location: { latitude: 48.936901, longitude: -54.5681 },
  },
  {
    id: "fa8ee2e9-fb94-4416-9ed0-4811efd488ae",
    icaoCode: "CYYR",
    iataCode: "YYR",
    name: "Goose Bay Intl",
    city: { id: "4670768b-9029-4de4-a078-19284031b8c5", name: "Goose Bay" },
    country: { code: "CA", name: "Canada" },
    timezone: "America/Goose_Bay",
    location: { latitude: 53.319168, longitude: -60.409444 },
  },
  {
    id: "6cf1fcd8-d072-46b5-8132-bd885b43dd97",
    icaoCode: "CYYT",
    iataCode: "YYT",
    name: "St. Johns Intl",
    city: { id: "e5c4da3c-30af-4a50-be48-832cdb854cd7", name: "St. Johns" },
    country: { code: "CA", name: "Canada" },
    timezone: "America/St_Johns",
    location: { latitude: 47.61861, longitude: -52.751945 },
  },
  {
    id: "f35c094a-bec5-4803-be32-bd80a14b441a",
    icaoCode: "EDDF",
    iataCode: "FRA",
    name: "Frankfurt Rhein/Main",
    city: { id: "e8e8d77d-4b22-42cb-b163-13d54eec3597", name: "Frankfurt" },
    country: { code: "DE", name: "Germany" },
    timezone: "Europe/Berlin",
    location: { latitude: 50.04693, longitude: 8.57397 },
  },
  {
    id: "5c88ea21-f482-47ff-8b1f-3d0c9bbd6caf",
    icaoCode: "EDDW",
    iataCode: "BRE",
    name: "Bremen",
    city: { id: "11fe7e0d-ef97-4a1d-9a87-8ad9da64fd91", name: "Bremen" },
    country: { code: "DE", name: "Germany" },
    timezone: "Europe/Berlin",
    location: { latitude: 53.0475, longitude: 8.786667 },
  },
  {
    id: "c39d6f52-84a1-4b73-9e6c-1f8a3d7b5e29",
    icaoCode: "EIKN",
    iataCode: "NOC",
    name: "Ireland West Knock",
    city: { id: "b6e3a827-4d19-4f52-9c7a-3e8b5d1f6a94", name: "Knock" },
    country: { code: "IE", name: "Ireland" },
    timezone: "Europe/Dublin",
    location: { latitude: 53.910278, longitude: -8.818611 },
  },
  {
    id: "2f1c5a84-6d3b-4e77-9a12-8c5b3e9d4f60",
    icaoCode: "EINN",
    iataCode: "SNN",
    name: "Shannon Intl",
    city: { id: "5a2e8c17-9b64-4d3f-8e71-2c6a9f4b1d83", name: "Shannon" },
    country: { code: "IE", name: "Ireland" },
    timezone: "Europe/Dublin",
    location: { latitude: 52.701978, longitude: -8.924817 },
  },
  {
    id: "616cbdd7-ccfc-4687-8cf6-1e7236435046",
    icaoCode: "EPWA",
    iataCode: "WAW",
    name: "Warsaw Chopin",
    city: { id: "ec2d2121-804b-4f8f-a9d7-991ebd8465e8", name: "Warsaw" },
    country: { code: "PL", name: "Poland" },
    timezone: "Europe/Warsaw",
    location: { latitude: 52.16575, longitude: 20.967123 },
  },
  {
    id: "c03a79fb-c5ae-46c3-95fe-f3b5dc7b85f3",
    icaoCode: "KBOS",
    iataCode: "BOS",
    name: "Boston Logan Intl",
    city: { id: "19364a7d-3982-43e5-9630-9ce7c3a44e98", name: "Boston" },
    country: { code: "US", name: "United States of America" },
    timezone: "America/New_York",
    location: { latitude: 42.36454, longitude: -71.01663 },
  },
  {
    id: "3c721cc6-c653-4fad-be43-dc9d6a149383",
    icaoCode: "KJFK",
    iataCode: "JFK",
    name: "New York JFK",
    city: { id: "6ef8953e-7c45-417a-b850-7e3c53de54cd", name: "New York" },
    country: { code: "US", name: "United States of America" },
    timezone: "America/New_York",
    location: { latitude: 40.6413, longitude: -73.7781 },
  },
  {
    id: "e764251b-bb25-4e8b-8cc7-11b0397b4554",
    icaoCode: "KPHL",
    iataCode: "PHL",
    name: "Philadelphia Intl",
    city: { id: "e30d5e72-29ca-4f01-8e75-fdc55e3b296a", name: "Philadelphia" },
    country: { code: "US", name: "United States of America" },
    timezone: "America/New_York",
    location: { latitude: 39.87113, longitude: -75.24349 },
  },
  {
    id: "79b8f884-f67d-4585-b540-36b0be7f551e",
    icaoCode: "LFPG",
    iataCode: "CDG",
    name: "Paris Charles de Gaulle",
    city: { id: "17c8f21f-b5a3-41f5-a1e3-16f4100c2342", name: "Paris" },
    country: { code: "FR", name: "France" },
    timezone: "Europe/Paris",
    location: { latitude: 49.00896, longitude: 2.55412 },
  },
  {
    id: "93a9db1c-5047-489c-a018-178c3abd8a02",
    icaoCode: "LFPO",
    iataCode: "ORY",
    name: "Paris Orly",
    city: { id: "17c8f21f-b5a3-41f5-a1e3-16f4100c2342", name: "Paris" },
    country: { code: "FR", name: "France" },
    timezone: "Europe/Paris",
    location: { latitude: 48.7233, longitude: 2.35944 },
  },
];

export const LIVE_FLIGHTS: LiveFlight[] = [
  {
    id: "b3899775-278e-4496-add1-21385a13d93e",
    flightNumber: "AA4908",
    status: FlightStatus.CheckedIn,
    serviceType: FlightServiceType.Passenger,
    operator: { icaoCode: "AAL", iataCode: "AA", shortName: "American Airlines" },
    registration: "N720AN",
    departure: { icaoCode: "KBOS", iataCode: "BOS" },
    destination: { icaoCode: "KPHL", iataCode: "PHL" },
    position: {
      ageSeconds: 12,
      latitude: 42.36454,
      longitude: -71.01663,
      altitude: 0,
      groundSpeed: 0,
      track: 0,
      isOnGround: true,
    },
  },
  {
    id: "05986dd3-ff01-4112-ad35-ecd85db05c77",
    flightNumber: "AA4909",
    status: FlightStatus.BoardingStarted,
    serviceType: FlightServiceType.Passenger,
    operator: { icaoCode: "AAL", iataCode: "AA", shortName: "American Airlines" },
    registration: "N721AN",
    departure: { icaoCode: "KBOS", iataCode: "BOS" },
    destination: { icaoCode: "KPHL", iataCode: "PHL" },
    position: {
      ageSeconds: 12,
      latitude: 42.36454,
      longitude: -71.01663,
      altitude: 0,
      groundSpeed: 0,
      track: 0,
      isOnGround: true,
    },
  },
  {
    id: "2d1c92f6-8ed1-4921-9a70-f71b1ed2e72d",
    flightNumber: "AA4912",
    status: FlightStatus.InCruise,
    serviceType: FlightServiceType.Passenger,
    operator: { icaoCode: "AAL", iataCode: "AA", shortName: "American Airlines" },
    registration: "N724AN",
    departure: { icaoCode: "KBOS", iataCode: "BOS" },
    destination: { icaoCode: "KPHL", iataCode: "PHL" },
    position: {
      ageSeconds: 12,
      latitude: 41.42673,
      longitude: -73.14063,
      altitude: 33000,
      groundSpeed: 347,
      track: 244,
      isOnGround: false,
    },
  },
  {
    id: "04be266c-df78-4bec-9f50-281cc02ce7f2",
    flightNumber: "AA4913",
    status: FlightStatus.TaxiingIn,
    serviceType: FlightServiceType.Passenger,
    operator: { icaoCode: "AAL", iataCode: "AA", shortName: "American Airlines" },
    registration: "N78881",
    departure: { icaoCode: "KBOS", iataCode: "BOS" },
    destination: { icaoCode: "KPHL", iataCode: "PHL" },
    position: {
      ageSeconds: 12,
      latitude: 39.8719,
      longitude: -75.2411,
      altitude: 0,
      groundSpeed: 14,
      track: 0,
      isOnGround: true,
    },
  },
  {
    id: "b88f1c0d-3a55-4ce0-9f7b-1c2d3e4f5a6b",
    flightNumber: "LH880",
    status: FlightStatus.InCruise,
    serviceType: FlightServiceType.Passenger,
    operator: { icaoCode: "DLH", iataCode: "LH", shortName: "Lufthansa" },
    registration: "D-AIML",
    departure: { icaoCode: "EDDF", iataCode: "FRA" },
    destination: { icaoCode: "LFPG", iataCode: "CDG" },
    position: {
      ageSeconds: 12,
      latitude: 49.64616,
      longitude: 5.96088,
      altitude: 26000,
      groundSpeed: 456,
      track: 255,
      isOnGround: false,
    },
  },
];

const BUSY_OPERATORS: LiveFlightOperator[] = [
  { icaoCode: "DLH", iataCode: "LH", shortName: "Lufthansa" },
  { icaoCode: "UAL", iataCode: "UA", shortName: "United" },
  { icaoCode: "DAL", iataCode: "DL", shortName: "Delta" },
  { icaoCode: "AAL", iataCode: "AA", shortName: "American Airlines" },
  { icaoCode: "BAW", iataCode: "BA", shortName: "British Airways" },
  { icaoCode: "AFR", iataCode: "AF", shortName: "Air France" },
  { icaoCode: "KLM", iataCode: "KL", shortName: "KLM" },
  { icaoCode: "LOT", iataCode: "LO", shortName: "LOT" },
  { icaoCode: "ICE", iataCode: "FI", shortName: "Icelandair" },
  { icaoCode: "XMP", iataCode: "XP", shortName: "Example Air" },
];

const BUSY_STATUSES = [
  FlightStatus.InCruise,
  FlightStatus.InCruise,
  FlightStatus.InCruise,
  FlightStatus.InCruise,
  FlightStatus.InCruise,
  FlightStatus.CheckedIn,
  FlightStatus.BoardingStarted,
  FlightStatus.BoardingFinished,
  FlightStatus.TaxiingOut,
  FlightStatus.TaxiingIn,
];

function wave(seed: number): number {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function busyFlight(index: number): LiveFlight {
  const operator = BUSY_OPERATORS[index % BUSY_OPERATORS.length];
  const departure = LIVE_AIRPORTS[index % LIVE_AIRPORTS.length];
  const destination = LIVE_AIRPORTS[(index * 7 + 3) % LIVE_AIRPORTS.length];
  const status = BUSY_STATUSES[index % BUSY_STATUSES.length];
  const onGround = status !== FlightStatus.InCruise;
  const progress = wave(index + 1);
  const at = onGround ? (status === FlightStatus.TaxiingIn ? destination : departure) : null;
  const latitude =
    at?.location.latitude ??
    departure.location.latitude +
      (destination.location.latitude - departure.location.latitude) * progress +
      (wave(index + 7) - 0.5) * 4;
  const longitude =
    at?.location.longitude ??
    departure.location.longitude +
      (destination.location.longitude - departure.location.longitude) * progress +
      (wave(index + 11) - 0.5) * 8;
  const number = 100 + ((index * 37) % 8900);

  return {
    id: `busy-${index}`,
    flightNumber: `${operator.iataCode}${number}`,
    status,
    serviceType: FlightServiceType.Passenger,
    operator,
    registration: `D-B${String(index).padStart(3, "0")}`,
    departure: { icaoCode: departure.icaoCode, iataCode: departure.iataCode },
    destination: { icaoCode: destination.icaoCode, iataCode: destination.iataCode },
    position: {
      ageSeconds: 4 + (index % 20),
      latitude: at === null ? latitude : latitude + (wave(index + 3) - 0.5) * 0.01,
      longitude: at === null ? longitude : longitude + (wave(index + 5) - 0.5) * 0.01,
      altitude: onGround ? 0 : 28000 + Math.round(wave(index + 13) * 12) * 1000,
      groundSpeed: onGround
        ? status === FlightStatus.TaxiingOut || status === FlightStatus.TaxiingIn
          ? 14
          : 0
        : 420 + Math.round(wave(index + 17) * 80),
      track: Math.round(wave(index + 19) * 359),
      isOnGround: onGround,
    },
  };
}

export function busyLiveFlights(count: number): LiveFlight[] {
  return Array.from({ length: count }, (_, index) => busyFlight(index));
}

export function loadedLiveFlightDetail(type?: string): LiveFlightDetail {
  const flight = flightFixture();
  if (type !== undefined) {
    flight.aircraft = { ...flight.aircraft, airframe: { ...flight.aircraft.airframe, type } };
  }

  return { state: LiveFlightDetailState.Loaded, flight, path: recordedTrack };
}

export const LOADING_LIVE_FLIGHT_DETAIL: LiveFlightDetail = {
  state: LiveFlightDetailState.Loading,
  flight: null,
  path: [],
};

export const FAILED_LIVE_FLIGHT_DETAIL: LiveFlightDetail = {
  state: LiveFlightDetailState.Failed,
  flight: null,
  path: [],
};

export const GONE_LIVE_FLIGHT_DETAIL: LiveFlightDetail = {
  state: LiveFlightDetailState.Gone,
  flight: null,
  path: [],
};

const MINUTE_MS = 60_000;
const START_OF_TODAY = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
const AMERICAN: LiveFlightOperator = { icaoCode: "AAL", iataCode: "AA", shortName: "American Airlines" };
const LUFTHANSA: LiveFlightOperator = { icaoCode: "DLH", iataCode: "LH", shortName: "Lufthansa" };
const EXAMPLE_AIR: LiveFlightOperator = { icaoCode: "XMP", iataCode: "XP", shortName: "Example Air" };
const BOS = { icaoCode: "KBOS", iataCode: "BOS" };
const PHL = { icaoCode: "KPHL", iataCode: "PHL" };
const FRA = { icaoCode: "EDDF", iataCode: "FRA" };
const JFK = { icaoCode: "KJFK", iataCode: "JFK" };
const SNN = { icaoCode: "EINN", iataCode: "SNN" };
const WAW = { icaoCode: "EPWA", iataCode: "WAW" };
const CDG = { icaoCode: "LFPG", iataCode: "CDG" };

function today(minutesAgo: number): Date {
  return new Date(Math.max(START_OF_TODAY, Date.now() - minutesAgo * MINUTE_MS));
}

function yesterdayAt(hours: number, minutes: number): Date {
  return new Date(START_OF_TODAY - 24 * 60 * MINUTE_MS + (hours * 60 + minutes) * MINUTE_MS);
}

// The flights that came on block last, latest first: two today, three yesterday (one diverted) and three on a
// fixed earlier date, so "Today", "Yesterday" and a date with its year all show whenever the stories run.
export const RECENT_FLIGHTS: RecentFlight[] = [
  {
    id: "17d2f703-957d-4ad1-a620-3c187a70c26a",
    flightNumber: "AA4914",
    operator: AMERICAN,
    departure: BOS,
    destination: PHL,
    diversion: null,
    onBlockTime: today(35),
  },
  {
    id: "8e3b1f0a-2c4d-4e5f-9a6b-7c8d9e0f1a2b",
    flightNumber: "LH400",
    operator: LUFTHANSA,
    departure: FRA,
    destination: JFK,
    diversion: null,
    onBlockTime: today(130),
  },
  {
    id: "d085c107-308d-48e6-9c93-beca6552a8a3",
    flightNumber: "AA4917",
    operator: AMERICAN,
    departure: BOS,
    destination: PHL,
    diversion: null,
    onBlockTime: yesterdayAt(14, 41),
  },
  {
    id: "4a5b6c7d-8e9f-4a0b-8c1d-2e3f4a5b6c7d",
    flightNumber: "XP212",
    operator: EXAMPLE_AIR,
    departure: WAW,
    destination: CDG,
    diversion: null,
    onBlockTime: yesterdayAt(11, 5),
  },
  {
    id: "9f8e7d6c-5b4a-4c3d-9e2f-1a0b9c8d7e6f",
    flightNumber: "LH401",
    operator: LUFTHANSA,
    departure: JFK,
    destination: FRA,
    diversion: SNN,
    onBlockTime: yesterdayAt(6, 40),
  },
  {
    id: "1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e",
    flightNumber: "LH1351",
    operator: LUFTHANSA,
    departure: WAW,
    destination: FRA,
    diversion: null,
    onBlockTime: new Date("2025-11-30T18:05:00Z"),
  },
  {
    id: "6c7d8e9f-0a1b-4c2d-8e3f-4a5b6c7d8e9f",
    flightNumber: "LH1033",
    operator: LUFTHANSA,
    departure: CDG,
    destination: FRA,
    diversion: null,
    onBlockTime: new Date("2025-11-30T09:20:00Z"),
  },
  {
    id: "23da8bc9-a21b-4678-b2e9-1151d3bd15ab",
    flightNumber: "AA4905",
    operator: AMERICAN,
    departure: BOS,
    destination: PHL,
    diversion: null,
    onBlockTime: new Date("2025-11-29T14:31:00Z"),
  },
];

// Frankfurt as the seeded stack holds it: its outline, runways, terminals, gates and stands.
export const FRANKFURT_OUTLINE: Airport = { ...frankfurt, shape: frankfurtLayoutData.outline };

const frankfurtRecords: AirportRecords = {
  runways: frankfurtLayoutData.runways as unknown as Runway[],
  terminals: frankfurtLayoutData.terminals as unknown as Terminal[],
  gates: frankfurtLayoutData.gates as unknown as Gate[],
  parkingPositions: frankfurtLayoutData.parkingPositions as unknown as ParkingPosition[],
};
const frankfurtMap = toAirportMap(NO_GROUND_DETAIL, frankfurtRecords);

export function frankfurtLayout(state: AirportLayoutState = AirportLayoutState.Shown): AirportLayout {
  if (state === AirportLayoutState.Loading || state === AirportLayoutState.Failed) {
    return { state, airport: null, runways: [], terminals: [], gates: [], parkingPositions: [], chart: null };
  }

  return { state, airport: FRANKFURT_OUTLINE, ...frankfurtRecords, chart: frankfurtMap };
}

// Taxiing at Warsaw, for the stories that draw its map under the aircraft there.
export const WARSAW_TAXIING_FLIGHT: LiveFlight = {
  id: "5e0c7a31-9d42-4b86-a1f7-3c8e2d6b9f04",
  flightNumber: "LO331",
  status: FlightStatus.TaxiingOut,
  serviceType: FlightServiceType.Passenger,
  operator: { icaoCode: "LOT", iataCode: "LO", shortName: "LOT" },
  registration: "SP-LVA",
  departure: { icaoCode: "EPWA", iataCode: "WAW" },
  destination: { icaoCode: "LFPG", iataCode: "CDG" },
  position: {
    ageSeconds: 5,
    latitude: 52.1702,
    longitude: 20.9723,
    altitude: 0,
    groundSpeed: 12,
    track: 330,
    isOnGround: true,
  },
};

// Warsaw with its ground detail from OpenStreetMap.
export function warsawLayout(): AirportLayout {
  return {
    state: AirportLayoutState.Shown,
    airport: warsawAirport,
    ...warsawRecords,
    chart: warsawMap,
  };
}

export const EMPTY_AIRPORT_LAYOUT: AirportLayout = {
  state: AirportLayoutState.Shown,
  airport: null,
  runways: [],
  terminals: [],
  gates: [],
  parkingPositions: [],
  chart: null,
};
