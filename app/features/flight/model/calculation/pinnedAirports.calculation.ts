import type { PinnedAirport } from "~/features/airport/hooks/usePinnedAirports";
import { type AirportOnFlight, AirportOnFlightType } from "~/features/flight/model/flight.model";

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
