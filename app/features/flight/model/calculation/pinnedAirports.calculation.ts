import type { PinnedAirport } from "~/features/airport/hooks/usePinnedAirports";
import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import { type AirportOnFlight, AirportOnFlightType, type Flight } from "~/features/flight/model/flight.model";
import type {
  FlightPins,
  FlightRunway,
  FlightStand,
  FlightUseOfAirport,
  PinnedFlight,
} from "~/features/flight/model/pinnedAirports.model";

type PinnedFlightAirport = {
  airport: PinnedAirport;
  role: AirportOnFlightType | null;
};

const ROLE_ORDER: AirportOnFlightType[] = [
  AirportOnFlightType.Departure,
  AirportOnFlightType.Destination,
  AirportOnFlightType.DestinationAlternate,
  AirportOnFlightType.EnrouteAlternate,
  AirportOnFlightType.EtopsEntry,
  AirportOnFlightType.EtopsExit,
];

export function airportsInRoleOrder(airports: AirportOnFlight[]): AirportOnFlight[] {
  return [...airports]
    .sort((a, b) => ROLE_ORDER.indexOf(a.type) - ROLE_ORDER.indexOf(b.type))
    .filter((airport, index, ordered) => ordered.findIndex(({ id }) => id === airport.id) === index);
}

export function pinnedInFlightOrder(pinned: PinnedAirport[], airports: AirportOnFlight[]): PinnedFlightAirport[] {
  const own = airportsInRoleOrder(airports).flatMap((airport) => {
    const pin = pinned.find(({ id }) => id === airport.id);

    return pin === undefined ? [] : [{ airport: pin, role: airport.type }];
  });
  const others = pinned
    .filter(({ id }) => !own.some(({ airport }) => airport.id === id))
    .map((airport) => ({ airport, role: null }));

  return [...own, ...others];
}

export function settleFlightPins(
  records: PinnedFlight[],
  pinnedIds: string[],
  currentFlightId: string | null,
  currentAirports: AirportOnFlight[],
): FlightPins {
  const current = airportsInRoleOrder(currentAirports);
  const currentIds = current.map(({ id }) => id);
  const held = records.map((record) => ({
    flightId: record.flightId,
    airportIds: record.airportIds.filter((id) => pinnedIds.includes(id)),
  }));
  const released = [
    ...new Set(held.filter(({ flightId }) => flightId !== currentFlightId).flatMap(({ airportIds }) => airportIds)),
  ];
  const unpin = released.filter((id) => !currentIds.includes(id));

  if (currentFlightId === null) {
    return { records: [], pin: [], unpin };
  }

  const own = held.find(({ flightId }) => flightId === currentFlightId);
  const pin = own === undefined ? current.filter(({ id }) => !pinnedIds.includes(id)) : [];
  const airportIds = [
    ...new Set([
      ...(own?.airportIds ?? []),
      ...released.filter((id) => currentIds.includes(id)),
      ...pin.map(({ id }) => id),
    ]),
  ];

  return { records: [{ flightId: currentFlightId, airportIds }], pin, unpin };
}

export function flightUseOfAirport(flight: Flight | null, airportId: string): FlightUseOfAirport | null {
  const airport = flight === null ? undefined : airportsInRoleOrder(flight.airports).find(({ id }) => id === airportId);

  if (flight === null || airport === undefined) {
    return null;
  }

  switch (airport.type) {
    case AirportOnFlightType.Departure:
      return {
        role: airport.type,
        end: "departure",
        runwayId: flight.departureRunwayId,
        parkingPositionId: flight.departureParkingPositionId,
      };
    case AirportOnFlightType.Destination:
      return {
        role: airport.type,
        end: "arrival",
        runwayId: flight.arrivalRunwayId,
        parkingPositionId: flight.arrivalParkingPositionId,
      };
    default:
      return { role: airport.type, end: null, runwayId: null, parkingPositionId: null };
  }
}

export function flightRunwaysAt(flight: Flight | null, airportId: string): FlightRunway[] {
  if (flight === null) {
    return [];
  }

  return airportsInRoleOrder(flight.airports).flatMap(({ id, type }): FlightRunway[] => {
    if (id !== airportId) {
      return [];
    }

    switch (type) {
      case AirportOnFlightType.Departure:
        return [{ end: "departure", runwayId: flight.departureRunwayId }];
      case AirportOnFlightType.Destination:
        return [{ end: "arrival", runwayId: flight.arrivalRunwayId }];
      default:
        return [];
    }
  });
}

export function flightStandsAt(flight: Flight | null, airportId: string): FlightStand[] {
  if (flight === null) {
    return [];
  }

  return airportsInRoleOrder(flight.airports).flatMap(({ id, type }): FlightStand[] => {
    if (id !== airportId) {
      return [];
    }

    switch (type) {
      case AirportOnFlightType.Departure:
        return [{ end: "departure", parkingPositionId: flight.departureParkingPositionId }];
      case AirportOnFlightType.Destination:
        return [{ end: "arrival", parkingPositionId: flight.arrivalParkingPositionId }];
      default:
        return [];
    }
  });
}

export function assignedRunwayIds(flightRunways: FlightRunway[]): string[] {
  return flightRunways.flatMap(({ runwayId }) => (runwayId === null ? [] : [runwayId]));
}

export function runwaysConfirmedByAtis(flightRunways: FlightRunway[], runwaysInUse: RunwaysInUse): string[] {
  return flightRunways.flatMap(({ end, runwayId }) =>
    runwayId !== null && runwaysInUse[end].includes(runwayId) ? [runwayId] : [],
  );
}
