import type { ApiHistoryFlight, HistoryFlight } from "~/features/flight/model/flightHistory.model";
import { durationMinutes } from "~/shared/lib/time";

function dateOrNull(value: string | null): Date | null {
  return value === null ? null : new Date(value);
}

export function toHistoryFlight(flight: ApiHistoryFlight, firstLandingFlightIds: ReadonlySet<string>): HistoryFlight {
  const offBlock = dateOrNull(flight.actualOffBlockTime);
  const onBlock = dateOrNull(flight.actualOnBlockTime);

  return {
    id: flight.id,
    flightNumber: flight.flightNumber,
    operator: flight.operator,
    departureAirport: flight.departureAirport,
    destinationAirport: flight.destinationAirport,
    offBlock,
    onBlock,
    blockMinutes: offBlock !== null && onBlock !== null ? durationMinutes(offBlock, onBlock) : null,
    path: flight.path,
    firstLandingInCity: firstLandingFlightIds.has(flight.id),
  };
}

export function historyCities(flight: HistoryFlight): string {
  return `${flight.departureAirport.city.name} to ${flight.destinationAirport.city.name}`;
}
