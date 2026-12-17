import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import { actualScheduleOf } from "~/features/flight/model/calculation/flightListTimes.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import type {
  ActivityTimeline,
  TimelineDay,
  TimelineFlight,
  TimelineGround,
  TimelineStage,
  TimelineTime,
} from "~/features/stats/model/activityTimeline.model";
import { addUtcDays, startOfUtcDay } from "~/shared/lib/date";
import { durationMinutes } from "~/shared/lib/time";

type Leg = {
  flight: Flight;
  current: boolean;
  stage: TimelineStage;
  offBlock: TimelineTime;
  onBlock: TimelineTime;
  drawnFrom: Date;
  drawnTo: Date;
};

function later(left: Date, right: Date): Date {
  return left > right ? left : right;
}

function closedLegs(flights: Flight[], start: Date, now: Date): Leg[] {
  return flights.flatMap((flight) => {
    const schedule = actualScheduleOf(flight);

    if (schedule === null || schedule.onBlockTime <= start || schedule.offBlockTime >= now) {
      return [];
    }

    return [
      {
        flight,
        current: false,
        stage: "flown",
        offBlock: { time: schedule.offBlockTime, provenance: "actual" },
        onBlock: { time: schedule.onBlockTime, provenance: "actual" },
        drawnFrom: schedule.offBlockTime,
        drawnTo: schedule.onBlockTime,
      },
    ];
  });
}

function currentLeg(flight: Flight, now: Date): Leg {
  const off = resolveBlockTime("offBlockTime", flight.timesheet);
  const on = resolveBlockTime("onBlockTime", flight.timesheet);
  const times = {
    flight,
    current: true,
    offBlock: { time: off.time, provenance: off.provenance },
    onBlock: { time: on.time, provenance: on.provenance },
  };

  if (off.provenance !== "actual") {
    const drawnFrom = later(off.time, now);
    const plannedMs = Math.max(0, on.time.getTime() - off.time.getTime());

    return { ...times, stage: "planned", drawnFrom, drawnTo: new Date(drawnFrom.getTime() + plannedMs) };
  }

  if (on.provenance !== "actual") {
    return { ...times, stage: "flying", drawnFrom: off.time, drawnTo: later(on.time, now) };
  }

  return { ...times, stage: "flown", drawnFrom: off.time, drawnTo: on.time };
}

function blockMinutesOf(leg: Leg, now: Date): number {
  return leg.stage === "flying"
    ? durationMinutes(leg.offBlock.time, now)
    : durationMinutes(leg.offBlock.time, leg.onBlock.time);
}

export function activityTimeline(
  flights: Flight[],
  currentFlight: Flight | null,
  now: Date,
  dayCount: number,
): ActivityTimeline {
  const end = addUtcDays(startOfUtcDay(now), 1);
  const start = addUtcDays(end, -dayCount);
  const length = end.getTime() - start.getTime();
  const at = (date: Date) => Math.min(1, Math.max(0, (date.getTime() - start.getTime()) / length));
  const nowAt = at(now);

  const days: TimelineDay[] = Array.from({ length: dayCount }, (_, index) => ({
    date: addUtcDays(start, index),
    at: index / dayCount,
    today: index === dayCount - 1,
  }));

  const current =
    currentFlight === null || flights.some((flight) => flight.id === currentFlight.id)
      ? null
      : currentLeg(currentFlight, now);
  const legs = [...closedLegs(flights, start, now), ...(current === null ? [] : [current])].sort(
    (left, right) => left.drawnFrom.getTime() - right.drawnFrom.getTime(),
  );

  const timelineFlights: TimelineFlight[] = legs
    .filter((leg) => leg.current || leg.drawnFrom < end)
    .map((leg) => {
      const from = at(leg.drawnFrom);
      const to = at(leg.drawnTo);

      return {
        id: leg.flight.id,
        flightNumber: leg.flight.flightNumber,
        fromIata: leg.flight.departureAirport.iataCode,
        toIata: leg.flight.destinationAirport.iataCode,
        status: leg.flight.status,
        serviceType: leg.flight.serviceType,
        current: leg.current,
        stage: leg.stage,
        offBlock: leg.offBlock,
        onBlock: leg.onBlock,
        blockMinutes: blockMinutesOf(leg, now),
        at: from,
        span: to - from,
        flownSpan: leg.stage === "flown" ? to - from : leg.stage === "flying" ? nowAt - from : 0,
        clippedStart: leg.drawnFrom < start,
        clippedEnd: leg.drawnTo > end,
      };
    });

  const ground = (iataCode: string, from: Date | null, until: Date | null): TimelineGround => {
    const left = from === null ? 0 : at(from);
    const right = until === null ? nowAt : at(until);

    return { iataCode, from, until, at: (left + right) / 2, span: right - left };
  };
  const departureOf = (leg: Leg) => (leg.stage === "planned" ? null : leg.drawnFrom);

  const grounds: TimelineGround[] = legs.flatMap((leg, index) => {
    const next = legs[index + 1];

    if (next !== undefined) {
      return [ground(next.flight.departureAirport.iataCode, leg.drawnTo, departureOf(next))];
    }

    return leg.stage === "flown" ? [ground(leg.flight.destinationAirport.iataCode, leg.drawnTo, null)] : [];
  });

  const [first] = legs;
  if (first !== undefined && first.drawnFrom > start) {
    grounds.unshift(ground(first.flight.departureAirport.iataCode, null, departureOf(first)));
  }

  const counted = timelineFlights.filter((flight) => flight.stage === "flown");

  return {
    now: nowAt,
    days,
    flights: timelineFlights,
    grounds,
    blockMinutes: counted.reduce((sum, flight) => sum + flight.blockMinutes, 0),
    flightCount: counted.length,
    inProgress: current === null || current.stage === "flown" ? null : current.flight.flightNumber,
  };
}
