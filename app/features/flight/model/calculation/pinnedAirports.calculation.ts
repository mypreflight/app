import type { PinnedAirport } from "~/features/airport/hooks/usePinnedAirports";
import { type AirportOnFlight, AirportOnFlightType } from "~/features/flight/model/flight.model";
import type { FlightPins, PinnedFlight } from "~/features/flight/model/pinnedAirports.model";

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
