import { FlightStatus } from "~/features/flight/model/flight.model";
import { livePhaseOf } from "~/features/live-map/model/calculation/livePhase.calculation";
import { type LiveFlight, LivePhase, type RecentFlight } from "~/features/live-map/model/liveMap.model";
import { toHuman } from "~/i18n/translate";
import { altitudeParts, altitudeText } from "~/shared/lib/altitude";
import { padZero } from "~/shared/lib/time";

const ABSENT = "—";
const DAY_MS = 86_400_000;
const UTC_CLOCK = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
const UTC_DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const UTC_DAY_AND_YEAR = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const SECONDS_PER_MINUTE = 60;

export function formatLiveAltitude(feet: number | null): string {
  return feet === null ? ABSENT : altitudeText(altitudeParts(Math.max(0, feet)));
}

export function formatLiveGroundSpeed(knots: number | null): string {
  return knots === null ? ABSENT : `${Math.round(knots)} kt`;
}

export function formatLiveTrack(degrees: number | null): string {
  return degrees === null ? ABSENT : `${padZero(Math.round(degrees) % 360, 3)}°`;
}

export function gateStatusLabel(flight: LiveFlight): string {
  if (flight.status === FlightStatus.BoardingFinished) {
    return toHuman.flight.status.standard(flight.status, flight.serviceType);
  }

  return toHuman.flight.status.short(flight.status, flight.serviceType);
}

export function groundAirportOf(flight: LiveFlight): string {
  return livePhaseOf(flight.status) === LivePhase.TaxiingIn ? flight.destination.iataCode : flight.departure.iataCode;
}

export function rowFigure(flight: LiveFlight): string {
  const { position } = flight;

  switch (livePhaseOf(flight.status)) {
    case LivePhase.AtTheGate:
      return gateStatusLabel(flight);
    case LivePhase.InTheAir:
      return `${formatLiveAltitude(position.altitude)} · ${formatLiveGroundSpeed(position.groundSpeed)}`;
    default:
      return `${groundAirportOf(flight)} · ${formatLiveGroundSpeed(position.groundSpeed)}`;
  }
}

export function isRowFigureData(flight: LiveFlight): boolean {
  return livePhaseOf(flight.status) !== LivePhase.AtTheGate;
}

export function positionAgeLabel(seconds: number): string {
  if (seconds < SECONDS_PER_MINUTE) {
    return `Position received ${Math.max(0, Math.round(seconds))} s ago`;
  }

  return `Position received ${Math.floor(seconds / SECONDS_PER_MINUTE)} min ago`;
}

export function routeCodes(flight: LiveFlight): string {
  return `${flight.departure.iataCode} → ${flight.destination.iataCode}`;
}

export function arrivedRoute(flight: RecentFlight): string {
  return `${flight.departure.iataCode} → ${(flight.diversion ?? flight.destination).iataCode}`;
}

export function arrivalClock(onBlockTime: Date): string {
  return `${UTC_CLOCK.format(onBlockTime)} UTC`;
}

export function arrivalDay(onBlockTime: Date, now: Date): string {
  const days = Math.round((startOfUtcDay(now) - startOfUtcDay(onBlockTime)) / DAY_MS);

  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";

  return onBlockTime.getUTCFullYear() === now.getUTCFullYear()
    ? UTC_DAY.format(onBlockTime)
    : UTC_DAY_AND_YEAR.format(onBlockTime);
}

function startOfUtcDay(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}
