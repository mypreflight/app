import type {
  AircraftHistoryEntry,
  ApiAircraftHistoryEntry,
  ApiAircraftHistoryFlight,
} from "~/features/aircraft/model/aircraftHistory.model";
import { toAircraftHistoryEntry } from "~/features/aircraft/model/mapper/aircraftHistory.mapper";
import {
  type Airframe,
  AirframeServiceType,
  PerformanceCode,
  SpeedUnit,
  WeightCategory,
} from "~/features/airframe/model/airframe.model";
import type { Airport } from "~/features/airport";
import type { HistoryAirport, HistoryOperator } from "~/features/flight/model/flightHistory.model";
import { DAY_MS, MINUTE_MS } from "~/shared/lib/time";
import { airbusA321, americanAirlines, boeing777300er, boston, newYork, philadelphia } from "./fleet";
import { frankfurt } from "./frankfurt";
import { lufthansa } from "./operators";

function historyAirport({ id, icaoCode, iataCode, name, city, location }: Airport): HistoryAirport {
  return { id, icaoCode, iataCode, name, city, location };
}

function historyOperator({ id, icaoCode, iataCode, shortName, logoUrl }: HistoryOperator): HistoryOperator {
  return { id, icaoCode, iataCode, shortName, logoUrl };
}

const BOS = historyAirport(boston);
const PHL = historyAirport(philadelphia);
const JFK = historyAirport(newYork);
const FRA = historyAirport(frankfurt);

const AA = historyOperator(americanAirlines);
const LH = historyOperator(lufthansa);
const CV: HistoryOperator = {
  id: "8c1b6f0e-2d47-4a91-b3f5-6e0d9a2c7b14",
  icaoCode: "CLX",
  iataCode: "CV",
  shortName: "Cargolux",
  logoUrl: null,
};

const airbusA330900: Airframe = {
  type: "A339",
  iataType: "339",
  name: "Airbus A330-900",
  cruiseSpeed: { value: 0.8, unit: SpeedUnit.Mach },
  serviceCeiling: 41400,
  performanceCode: PerformanceCode.D,
  weightCategory: WeightCategory.Heavy,
  serviceType: AirframeServiceType.Passenger,
};

const boeing747400f: Airframe = {
  type: "B74F",
  iataType: "74Y",
  name: "Boeing 747-400F",
  cruiseSpeed: { value: 0.85, unit: SpeedUnit.Mach },
  serviceCeiling: 43000,
  performanceCode: PerformanceCode.D,
  weightCategory: WeightCategory.Heavy,
  serviceType: AirframeServiceType.Cargo,
};

export const gulfstreamG650: Airframe = {
  type: "GLF6",
  iataType: null,
  name: "Gulfstream G650",
  cruiseSpeed: { value: 0.85, unit: SpeedUnit.Mach },
  serviceCeiling: 51000,
  performanceCode: PerformanceCode.C,
  weightCategory: WeightCategory.Medium,
  serviceType: AirframeServiceType.Passenger,
};

export function daysAgo(days: number): Date {
  return new Date(Date.now() - days * DAY_MS);
}

type LegFixture = {
  id: string;
  flightNumber: string;
  from: HistoryAirport;
  to: HistoryAirport;
  landedAt?: HistoryAirport | null;
  offBlockDaysAgo: number | null;
  blockMinutes?: number;
};

function leg({
  id,
  flightNumber,
  from,
  to,
  landedAt = to,
  offBlockDaysAgo,
  blockMinutes = 90,
}: LegFixture): ApiAircraftHistoryFlight {
  const offBlock = offBlockDaysAgo === null ? null : daysAgo(offBlockDaysAgo);
  const onBlock =
    offBlock === null || landedAt === null ? null : new Date(offBlock.getTime() + blockMinutes * MINUTE_MS);

  return {
    id,
    flightNumber,
    departureAirport: from,
    destinationAirport: to,
    landingAirport: landedAt,
    actualOffBlockTime: offBlock?.toISOString() ?? null,
    actualOnBlockTime: onBlock?.toISOString() ?? null,
  };
}

function entry(answer: ApiAircraftHistoryEntry): AircraftHistoryEntry {
  return toAircraftHistoryEntry(answer);
}

export const withYouAircraft = entry({
  id: "7e059d96-260c-44e3-a08c-a216cb76398b",
  registration: "N729AN",
  airframe: boeing777300er,
  livery: "Breast Cancer Awareness (2022)",
  isConfirmed: true,
  operator: AA,
  lastAirport: BOS,
  lastAirportUpdatedAt: daysAgo(0).toISOString(),
  flights: [
    leg({
      id: "5f2c6e3d-9b4a-4d18-8e72-1a3c9f5b8d04",
      flightNumber: "AA4918",
      from: BOS,
      to: PHL,
      landedAt: null,
      offBlockDaysAgo: 0,
    }),
  ],
});

export const unconfirmedCheckedInAircraft = entry({
  id: "785bdfda-291a-4c11-a5d9-b57b5c0b8e5e",
  registration: "D-AIMK",
  airframe: airbusA330900,
  livery: "Cheers to 70 Years (2025)",
  isConfirmed: false,
  operator: LH,
  lastAirport: FRA,
  lastAirportUpdatedAt: daysAgo(3).toISOString(),
  flights: [
    leg({
      id: "7e2b8d5c-a6f3-4049-98b1-d4f9a2e35b67",
      flightNumber: "LH83",
      from: FRA,
      to: JFK,
      landedAt: null,
      offBlockDaysAgo: null,
    }),
  ],
});

export const movedAircraft = entry({
  id: "30a0d850-5440-436d-95a2-fa8fdc79f715",
  registration: "N728AN",
  airframe: boeing777300er,
  livery: "Stand Up To Cancer (2023)",
  isConfirmed: true,
  operator: AA,
  lastAirport: JFK,
  lastAirportUpdatedAt: daysAgo(4).toISOString(),
  flights: [
    leg({
      id: "d085c107-308d-48e6-9c93-beca6552a8a3",
      flightNumber: "AA4917",
      from: BOS,
      to: PHL,
      offBlockDaysAgo: 6,
      blockMinutes: 91,
    }),
  ],
});

// The day the flight came on block: the day after off-block when it lands past midnight UTC.
export const movedAircraftLeftOn = movedAircraft.flights[0]?.onBlock ?? daysAgo(6);

export const homeBaseAircraft = entry({
  id: "8694eb6d-83e4-4f24-8a72-b67523b4d6bf",
  registration: "N724AN",
  airframe: boeing777300er,
  livery: "Heritage TWA (2019)",
  isConfirmed: true,
  operator: AA,
  lastAirport: PHL,
  lastAirportUpdatedAt: daysAgo(8).toISOString(),
  flights: [
    leg({ id: "0d6f2e51-7c3b-4b89-a1e4-5f9c2d8b7a10", flightNumber: "AA4912", from: BOS, to: PHL, offBlockDaysAgo: 8 }),
    leg({
      id: "1a7e3f62-8d4c-4c9a-b2f5-6a0d3e9c8b21",
      flightNumber: "AA101",
      from: JFK,
      to: BOS,
      offBlockDaysAgo: 12,
      blockMinutes: 75,
    }),
    leg({
      id: "2b8f4a73-9e5d-4dab-83a6-7b1e4fad9c32",
      flightNumber: "AA100",
      from: PHL,
      to: JFK,
      offBlockDaysAgo: 15,
      blockMinutes: 64,
    }),
    leg({
      id: "3c9a5b84-af6e-4ebc-94b7-8c2f5abe0d43",
      flightNumber: "AA4905",
      from: BOS,
      to: PHL,
      offBlockDaysAgo: 21,
    }),
  ],
});

export const unknownLocationAircraft = entry({
  id: "a9b9205d-53b1-4eec-bb24-548a12159997",
  registration: "D-AIMF",
  airframe: airbusA330900,
  livery: "New Livery (2018)",
  isConfirmed: true,
  operator: LH,
  lastAirport: null,
  lastAirportUpdatedAt: null,
  flights: [
    leg({
      id: "d4a25ef2-39cf-484c-af00-a548999e8699",
      flightNumber: "LH43",
      from: JFK,
      to: FRA,
      offBlockDaysAgo: 30,
      blockMinutes: 465,
    }),
  ],
});

export const divertedAircraft = entry({
  id: "b2f5c1d4-9e3a-4c77-8a61-5d0f2b7e9c44",
  registration: "LX-VCA",
  airframe: boeing747400f,
  livery: "Cargolux (2019)",
  isConfirmed: true,
  operator: CV,
  lastAirport: PHL,
  lastAirportUpdatedAt: daysAgo(40).toISOString(),
  flights: [
    leg({
      id: "6a1e9b4f-7c23-4da6-8f58-0b3d4e6a7c19",
      flightNumber: "CV2015",
      from: FRA,
      to: JFK,
      landedAt: PHL,
      offBlockDaysAgo: 40,
      blockMinutes: 535,
    }),
  ],
});

export const shuttleAircraft = entry({
  id: "6c48d613-6582-49de-afbb-89fdc7cac0b7",
  registration: "N117NN",
  airframe: airbusA321,
  livery: "Standard (2013)",
  isConfirmed: true,
  operator: AA,
  lastAirport: PHL,
  lastAirportUpdatedAt: daysAgo(50).toISOString(),
  flights: [
    leg({
      id: "4dab6c95-b07f-4fcd-a5c8-9d306bcf1e54",
      flightNumber: "AA2104",
      from: JFK,
      to: PHL,
      offBlockDaysAgo: 50,
    }),
    leg({
      id: "5ebc7da6-c18a-4add-b6d9-ae417cd02f65",
      flightNumber: "AA2103",
      from: BOS,
      to: JFK,
      offBlockDaysAgo: 51,
    }),
    leg({
      id: "6fcd8eb7-d29b-4bee-87ea-bf528de13a76",
      flightNumber: "AA2102",
      from: PHL,
      to: BOS,
      offBlockDaysAgo: 52,
    }),
    leg({
      id: "70de9fc8-e3ac-4cff-98fb-c0639ef24b87",
      flightNumber: "AA2101",
      from: JFK,
      to: PHL,
      offBlockDaysAgo: 53,
    }),
  ],
});

export const noArtAircraft: AircraftHistoryEntry = {
  ...movedAircraft,
  id: "9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a",
  registration: "N650GA",
  airframe: gulfstreamG650,
  livery: "Standard",
};

export const aircraftHistoryEntries: AircraftHistoryEntry[] = [
  withYouAircraft,
  unconfirmedCheckedInAircraft,
  movedAircraft,
  homeBaseAircraft,
  unknownLocationAircraft,
  divertedAircraft,
  shuttleAircraft,
];

export const singleAirlineEntries: AircraftHistoryEntry[] = [movedAircraft, homeBaseAircraft];
