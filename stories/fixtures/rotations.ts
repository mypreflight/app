import type { LatLngTuple } from "leaflet";
import type { Airport } from "~/features/airport/model/airport.model";
import { type Flight, FlightStatus } from "~/features/flight";
import type { Operator } from "~/features/operator/model/operator.model";
import { Rotation, RotationStatus } from "~/features/rotation/model/rotation.model";
import type { FlownLegRecord, FlownLegs, LegInProgress } from "~/features/rotation/model/rotationTimeline.model";
import type { LegAirportResponse, LegFlightResponse, RotationLegResponse } from "~/features/rotation/request";
import { americanAirlines, boston, newYork, philadelphia } from "./fleet";
import { flightFixture, flownTrack, type RouteFixture } from "./flights";
import { frankfurt } from "./frankfurt";
import { lufthansa } from "./operators";

export const VERA_ID = "2f8b6c1d-4e7a-4c39-9b05-6d1e3a8f7c24";

export const ROTATION_AIRPORTS: Airport[] = [frankfurt, newYork, boston, philadelphia];

export const ROTATION_OPERATORS: ReadonlyMap<string, Operator> = new Map([
  [lufthansa.id, lufthansa],
  [americanAirlines.id, americanAirlines],
]);

export const BETWEEN_LEGS_NOW = new Date("2026-12-03T20:30:00.000Z");

export const IN_FLIGHT_NOW = new Date("2026-12-04T22:10:00.000Z");

function legAirport({ id, iataCode, icaoCode, name }: Airport): LegAirportResponse {
  return { id, iataCode, icaoCode, name };
}

function legFlight(id: string, flightNumber: string, status: FlightStatus): LegFlightResponse {
  return { id, flightNumber, status };
}

type LegOptions = {
  id: string;
  flightNumber: string;
  from: Airport;
  to: Airport;
  offBlock: string;
  blockMinutes: number;
  flight: LegFlightResponse | null;
};

function leg({ id, flightNumber, from, to, offBlock, blockMinutes, flight }: LegOptions): RotationLegResponse {
  const offBlockTime = new Date(offBlock);

  return {
    id,
    flightNumber,
    departure: legAirport(from),
    arrival: legAirport(to),
    offBlockTime: offBlockTime.toISOString(),
    onBlockTime: new Date(offBlockTime.getTime() + blockMinutes * 60_000).toISOString(),
    blockTime: blockMinutes,
    flight,
  };
}

type RotationOptions = {
  id: string;
  name: string;
  operator: Operator;
  status: RotationStatus;
  legs: RotationLegResponse[];
  cancellationReason?: string;
};

function rotation({ id, name, operator, status, legs, cancellationReason }: RotationOptions): Rotation {
  const isCanceled = status === RotationStatus.Canceled;

  return new Rotation({
    id,
    name,
    operatorId: operator.id,
    pilotId: VERA_ID,
    status,
    createdBy: { id: "721ab705-8608-4386-86b4-2f391a3655a7", name: "Alice Doe" },
    updatedBy: null,
    canceledBy: isCanceled ? { id: "721ab705-8608-4386-86b4-2f391a3655a7", name: "Alice Doe" } : null,
    cancellationReason: cancellationReason ?? null,
    legs,
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: null,
    canceledAt: isCanceled ? "2026-11-24T08:15:00.000Z" : null,
  });
}

function outline(route: RouteFixture, reversed: boolean): LatLngTuple[] {
  const flight: Flight = flightFixture({ route, status: FlightStatus.Closed });
  const path = flownTrack(flight)
    .filter((_, index, points) => index % 4 === 0 || index === points.length - 1)
    .map((point): LatLngTuple => [point.latitude, point.longitude]);

  return reversed ? [...path].reverse() : path;
}

type FlownOptions = {
  offBlock: string;
  onBlock: string;
  operator: Operator;
  route: RouteFixture | null;
  reversed?: boolean;
};

function flownLeg({ offBlock, onBlock, operator, route, reversed = false }: FlownOptions): FlownLegRecord {
  return {
    offBlock: new Date(offBlock),
    onBlock: new Date(onBlock),
    path: route === null ? null : outline(route, reversed),
    operator,
  };
}

export const underwayRotation = rotation({
  id: "8d3e2b71-0c4f-4a59-a6e8-1f7b9c2d5e30",
  name: "FRA-JFK-FRA 2026-12-03",
  operator: lufthansa,
  status: RotationStatus.InProgress,
  legs: [
    leg({
      id: "lh404-leg",
      flightNumber: "LH404",
      from: frankfurt,
      to: newYork,
      offBlock: "2026-12-03T10:00:00.000Z",
      blockMinutes: 515,
      flight: legFlight("lh404-flight", "LH404", FlightStatus.Closed),
    }),
    leg({
      id: "lh405-leg",
      flightNumber: "LH405",
      from: newYork,
      to: frankfurt,
      offBlock: "2026-12-04T17:40:00.000Z",
      blockMinutes: 495,
      flight: legFlight("lh405-flight", "LH405", FlightStatus.Ready),
    }),
  ],
});

export const shuttleRotation = rotation({
  id: "4a7c1e95-2b6d-4f08-8c3a-9e5d7b1f0a62",
  name: "BOS-PHL-JFK-BOS 2026-11-30",
  operator: americanAirlines,
  status: RotationStatus.Finished,
  legs: [
    leg({
      id: "aa4912-leg",
      flightNumber: "AA4912",
      from: boston,
      to: philadelphia,
      offBlock: "2026-11-30T13:00:00.000Z",
      blockMinutes: 85,
      flight: legFlight("aa4912-flight", "AA4912", FlightStatus.Closed),
    }),
    leg({
      id: "aa4913-leg",
      flightNumber: "AA4913",
      from: philadelphia,
      to: newYork,
      offBlock: "2026-11-30T15:30:00.000Z",
      blockMinutes: 75,
      flight: legFlight("aa4913-flight", "AA4913", FlightStatus.Closed),
    }),
    leg({
      id: "aa4914-leg",
      flightNumber: "AA4914",
      from: newYork,
      to: boston,
      offBlock: "2026-11-30T18:00:00.000Z",
      blockMinutes: 80,
      flight: legFlight("aa4914-flight", "AA4914", FlightStatus.Closed),
    }),
  ],
});

export const finishedRotation = rotation({
  id: "c2f9a8e4-7d1b-4e36-b5a0-3e8c6f2d9b17",
  name: "FRA-JFK-FRA 2026-11-20",
  operator: lufthansa,
  status: RotationStatus.Finished,
  legs: [
    leg({
      id: "lh400-leg",
      flightNumber: "LH400",
      from: frankfurt,
      to: newYork,
      offBlock: "2026-11-20T10:00:00.000Z",
      blockMinutes: 535,
      flight: legFlight("lh400-flight", "LH400", FlightStatus.Closed),
    }),
    leg({
      id: "lh401-leg",
      flightNumber: "LH401",
      from: newYork,
      to: frankfurt,
      offBlock: "2026-11-21T18:30:00.000Z",
      blockMinutes: 475,
      flight: legFlight("lh401-flight", "LH401", FlightStatus.Closed),
    }),
  ],
});

export const canceledRotation = rotation({
  id: "6e1b4d83-9a2c-4f75-8d06-2c7a5e9f1b48",
  name: "FRA-JFK-FRA 2026-11-26",
  operator: lufthansa,
  status: RotationStatus.Canceled,
  cancellationReason: "The aircraft went into heavy maintenance after the first leg.",
  legs: [
    leg({
      id: "lh402-leg",
      flightNumber: "LH402",
      from: frankfurt,
      to: newYork,
      offBlock: "2026-11-26T10:00:00.000Z",
      blockMinutes: 520,
      flight: legFlight("lh402-flight", "LH402", FlightStatus.Closed),
    }),
    leg({
      id: "lh403-leg",
      flightNumber: "LH403",
      from: newYork,
      to: frankfurt,
      offBlock: "2026-11-27T17:40:00.000Z",
      blockMinutes: 495,
      flight: null,
    }),
  ],
});

export const FLOWN_LEGS: FlownLegs = new Map([
  [
    "lh404-flight",
    flownLeg({
      offBlock: "2026-12-03T10:05:00.000Z",
      onBlock: "2026-12-03T18:44:00.000Z",
      operator: lufthansa,
      route: "longHaul",
    }),
  ],
  [
    "aa4912-flight",
    flownLeg({
      offBlock: "2026-11-30T13:04:00.000Z",
      onBlock: "2026-11-30T14:22:00.000Z",
      operator: americanAirlines,
      route: "short",
    }),
  ],
  [
    "aa4913-flight",
    flownLeg({
      offBlock: "2026-11-30T15:41:00.000Z",
      onBlock: "2026-11-30T16:50:00.000Z",
      operator: americanAirlines,
      route: null,
    }),
  ],
  [
    "aa4914-flight",
    flownLeg({
      offBlock: "2026-11-30T18:02:00.000Z",
      onBlock: "2026-11-30T19:15:00.000Z",
      operator: americanAirlines,
      route: null,
    }),
  ],
  [
    "lh400-flight",
    flownLeg({
      offBlock: "2026-11-20T10:05:00.000Z",
      onBlock: "2026-11-20T19:06:00.000Z",
      operator: lufthansa,
      route: "longHaul",
    }),
  ],
  [
    "lh401-flight",
    flownLeg({
      offBlock: "2026-11-21T18:26:00.000Z",
      onBlock: "2026-11-22T02:14:00.000Z",
      operator: lufthansa,
      route: "longHaul",
      reversed: true,
    }),
  ],
  [
    "lh402-flight",
    flownLeg({
      offBlock: "2026-11-26T10:12:00.000Z",
      onBlock: "2026-11-26T18:58:00.000Z",
      operator: lufthansa,
      route: "longHaul",
    }),
  ],
]);

export const LH405_IN_FLIGHT: LegInProgress = {
  id: "lh405-flight",
  timesheet: {
    scheduled: {
      offBlockTime: new Date("2026-12-04T17:40:00.000Z"),
      takeoffTime: new Date("2026-12-04T18:00:00.000Z"),
      arrivalTime: new Date("2026-12-05T01:40:00.000Z"),
      onBlockTime: new Date("2026-12-05T01:55:00.000Z"),
    },
    estimated: {
      offBlockTime: new Date("2026-12-04T17:52:00.000Z"),
      takeoffTime: new Date("2026-12-04T18:14:00.000Z"),
      arrivalTime: new Date("2026-12-05T01:51:00.000Z"),
      onBlockTime: new Date("2026-12-05T02:03:00.000Z"),
    },
    actual: {
      offBlockTime: new Date("2026-12-04T17:52:00.000Z"),
      takeoffTime: new Date("2026-12-04T18:15:00.000Z"),
      arrivalTime: null,
      onBlockTime: null,
    },
  },
};
