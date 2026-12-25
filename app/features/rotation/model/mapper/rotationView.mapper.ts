import type { AirportMarker } from "~/features/airport";
import type { TimeProvenance } from "~/features/flight/model/blockEvents.model";
import { combinedProvenance } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import { CERTAINTY_PREFIX, type NextBlockEvent, type TimedLeg } from "~/features/rotation/model/rotationTimeline.model";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

export function rotationDates(legs: TimedLeg[]): string {
  const first = legs.at(0);
  const last = legs.at(-1);

  if (first === undefined || last === undefined) {
    return "";
  }

  const start = dateToIcaoDate(first.offBlock.time);
  const end = dateToIcaoDate(last.onBlock.time);

  return start === end ? start : `${start}–${end}`;
}

export function legFlightPath(leg: TimedLeg): string | null {
  const flight = leg.leg.flight;

  if (flight === null) {
    return null;
  }

  return leg.stage === "flown" || leg.stage === "cancelled" ? `/flight-history/${flight.id}` : `/track/${flight.id}`;
}

export function rotationTransitionName(rotationId: string): string {
  return `rotation-timeline-${rotationId}`;
}

const NON_BREAKING_HYPHEN = "‑";

export function blockEventLabel(event: string, provenance: TimeProvenance): string {
  const prefix = CERTAINTY_PREFIX[provenance];
  const unbroken = event.replaceAll("-", NON_BREAKING_HYPHEN);

  return prefix === "" ? `${unbroken.charAt(0).toUpperCase()}${unbroken.slice(1)}` : `${prefix}${unbroken}`;
}

export function nextBlockEventOf(leg: TimedLeg): NextBlockEvent {
  const isFlying = leg.stage === "flying";
  const time = isFlying ? leg.onBlock : leg.offBlock;
  const event = isFlying ? "on-block" : "off-block";

  return {
    label: `${blockEventLabel(event, time.provenance)} ${leg.leg.flightNumber}`,
    route: `${leg.leg.departure.iataCode} → ${leg.leg.arrival.iataCode}`,
    time: time.time,
  };
}

export function outToInLabel(legs: TimedLeg[]): string {
  const flying = legs.filter((leg) => leg.stage !== "cancelled");
  const first = flying.at(0);
  const last = flying.at(-1);
  const provenance =
    first === undefined || last === undefined
      ? "scheduled"
      : combinedProvenance(first.offBlock.provenance, last.onBlock.provenance);

  return blockEventLabel("first off-block to last on-block", provenance);
}

type Station = TimedLeg["leg"]["departure"];

function cityOf(station: Station, airports: ReadonlyMap<string, AirportMarker>): string {
  return airports.get(station.id)?.city.name ?? station.name;
}

function listed(names: string[]): string {
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function rotationJourney(legs: TimedLeg[], airports: ReadonlyMap<string, AirportMarker>): string {
  const flying = legs.filter((leg) => leg.stage !== "cancelled");
  const first = flying.at(0) ?? legs.at(0);
  const last = flying.at(-1) ?? legs.at(-1);

  if (first === undefined || last === undefined) {
    return "";
  }

  const origin = cityOf(first.leg.departure, airports);
  const end = cityOf(last.leg.arrival, airports);
  const via = [...new Set(flying.slice(0, -1).map((leg) => cityOf(leg.leg.arrival, airports)))].filter(
    (city) => city !== origin && city !== end,
  );
  const through = via.length === 0 ? "" : ` via ${listed(via)}`;

  return origin === end ? `Round trip from ${origin}${through}` : `${origin} to ${end}${through}`;
}

export function totalBlockLabel(legs: TimedLeg[]): string {
  const provenance = legs
    .filter((leg) => leg.stage !== "cancelled")
    .flatMap((leg) => [leg.offBlock.provenance, leg.onBlock.provenance])
    .reduce<TimeProvenance | null>(
      (combined, next) => (combined === null ? next : combinedProvenance(combined, next)),
      null,
    );

  return blockEventLabel("block", provenance ?? "scheduled");
}
