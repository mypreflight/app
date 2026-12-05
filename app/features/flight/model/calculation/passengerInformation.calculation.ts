import { Deck } from "~/features/cabin-layout/model/cabinLayout.model";
import { CABIN_ORDER } from "~/features/cabin-layout/model/seatAppearance.model";
import { isBoarded } from "~/features/flight/model/calculation/manifest.calculation";
import { type Loadsheet, type ManifestPassenger, SpecialServiceRequest } from "~/features/flight/model/flight.model";
import type {
  CabinCount,
  CabinShare,
  PassengerLoad,
  RequestCount,
  RequestedService,
} from "~/features/flight/model/passengerInformation.model";

const REQUEST_ORDER = Object.values(SpecialServiceRequest);

const SEAT = /^(\d+)([A-Z]*)$/;

export function findSpecialServiceRequest(value: string | null | undefined): SpecialServiceRequest | null {
  return REQUEST_ORDER.find((request) => request === value) ?? null;
}

function seatKey(passenger: ManifestPassenger): [number, number, string] {
  const match = SEAT.exec(passenger.designator);
  const row = match === null ? Number.MAX_SAFE_INTEGER : Number(match[1]);

  return [passenger.deck === Deck.Upper ? 1 : 0, row, match?.[2] ?? passenger.designator];
}

export function compareSeats(left: ManifestPassenger, right: ManifestPassenger): number {
  const [leftDeck, leftRow, leftLetter] = seatKey(left);
  const [rightDeck, rightRow, rightLetter] = seatKey(right);

  return leftDeck - rightDeck || leftRow - rightRow || leftLetter.localeCompare(rightLetter);
}

export function bySeat(passengers: ManifestPassenger[]): ManifestPassenger[] {
  return [...passengers].sort(compareSeats);
}

export function requestedServices(passengers: ManifestPassenger[]): RequestedService[] {
  return passengers.filter((passenger): passenger is RequestedService => passenger.ssr !== null).sort(compareSeats);
}

export function requestCounts(services: RequestedService[]): RequestCount[] {
  return REQUEST_ORDER.map((request) => ({
    request,
    count: services.filter((service) => service.ssr === request).length,
  })).filter(({ count }) => count > 0);
}

export function cabinCounts(passengers: ManifestPassenger[]): CabinCount[] {
  return CABIN_ORDER.map((cabin) => ({
    cabin,
    count: passengers.filter((passenger) => passenger.cabin === cabin).length,
  })).filter(({ count }) => count > 0);
}

export function cabinShares(counts: CabinCount[]): CabinShare[] {
  const total = counts.reduce((sum, { count }) => sum + count, 0);

  if (total === 0) {
    return counts.map((count) => ({ ...count, share: 0, change: null }));
  }

  const exact = counts.map(({ count }) => (count * 100) / total);
  const shares = exact.map(Math.floor);
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - shares[index] }))
    .sort((left, right) => right.remainder - left.remainder);
  const missing = 100 - shares.reduce((sum, share) => sum + share, 0);

  for (const { index } of byRemainder.slice(0, missing)) {
    shares[index] += 1;
  }

  return counts.map((count, index) => ({ ...count, share: shares[index], change: null }));
}

function statedCounts(loadsheet: Loadsheet): CabinCount[] | null {
  const split = loadsheet.passengersByCabin;

  if (split === null || split === undefined || Object.keys(split).length === 0) {
    return null;
  }

  return CABIN_ORDER.map((cabin) => ({ cabin, count: split[cabin] ?? 0 })).filter(({ count }) => count > 0);
}

export function passengerLoad(
  loadsheet: Loadsheet | null,
  latest: boolean,
  passengers: ManifestPassenger[],
): PassengerLoad {
  const boarded = cabinCounts(passengers.filter(isBoarded));
  const boardedTotal = boarded.reduce((sum, { count }) => sum + count, 0);

  if (loadsheet === null) {
    return { passengers: boardedTotal, change: null, cabins: cabinShares(boarded) };
  }

  const stated = statedCounts(loadsheet);

  if (stated !== null) {
    return { passengers: loadsheet.passengers, change: null, cabins: cabinShares(stated) };
  }

  const seated = latest && boardedTotal === loadsheet.passengers ? boarded : [];

  return { passengers: loadsheet.passengers, change: null, cabins: cabinShares(seated) };
}

export function supernumeraryLoad(loadsheet: Loadsheet | null): PassengerLoad {
  return { passengers: loadsheet?.passengers ?? 0, change: null, cabins: [] };
}

export function loadChanges(current: PassengerLoad, reference: PassengerLoad): PassengerLoad {
  const before = new Map(reference.cabins.map(({ cabin, count }) => [cabin, count]));
  const comparable = reference.cabins.length > 0 || reference.passengers === 0;

  return {
    ...current,
    change: current.passengers - reference.passengers,
    cabins: current.cabins.map((cabin) => ({
      ...cabin,
      change: comparable ? cabin.count - (before.get(cabin.cabin) ?? 0) : null,
    })),
  };
}
