import { actualScheduleOf, blockMinutesOf } from "~/features/flight/model/calculation/flightListTimes.calculation";
import type { FilledSchedule, Flight } from "~/features/flight/model/flight.model";
import type {
  ActivityTimeline,
  TimelineDay,
  TimelineFlight,
  TimelineGround,
} from "~/features/stats/model/activityTimeline.model";
import { addUtcDays, startOfUtcDay } from "~/shared/lib/date";

type FlownLeg = {
  flight: Flight;
  schedule: FilledSchedule;
};

function flownLegs(flights: Flight[], start: Date, now: Date): FlownLeg[] {
  return flights
    .flatMap((flight) => {
      const schedule = actualScheduleOf(flight);

      return schedule === null ? [] : [{ flight, schedule }];
    })
    .filter(({ schedule }) => schedule.onBlockTime > start && schedule.offBlockTime < now)
    .sort((left, right) => left.schedule.offBlockTime.getTime() - right.schedule.offBlockTime.getTime());
}

export function activityTimeline(flights: Flight[], now: Date, dayCount: number): ActivityTimeline {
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

  const legs = flownLegs(flights, start, now);

  const timelineFlights: TimelineFlight[] = legs.map(({ flight, schedule }) => {
    const from = at(schedule.offBlockTime);

    return {
      id: flight.id,
      flightNumber: flight.flightNumber,
      fromIata: flight.departureAirport.iataCode,
      toIata: flight.destinationAirport.iataCode,
      offBlock: schedule.offBlockTime,
      onBlock: schedule.onBlockTime,
      blockMinutes: blockMinutesOf(schedule),
      at: from,
      span: at(schedule.onBlockTime) - from,
      clippedStart: schedule.offBlockTime < start,
    };
  });

  const ground = (iataCode: string, from: Date | null, until: Date | null): TimelineGround => {
    const left = from === null ? 0 : at(from);
    const right = until === null ? nowAt : at(until);

    return { iataCode, from, until, at: (left + right) / 2, span: right - left };
  };

  const grounds: TimelineGround[] = legs.map(({ flight, schedule }, index) => {
    const next = legs[index + 1];

    return next === undefined
      ? ground(flight.destinationAirport.iataCode, schedule.onBlockTime, null)
      : ground(next.flight.departureAirport.iataCode, schedule.onBlockTime, next.schedule.offBlockTime);
  });

  const [first] = legs;
  if (first !== undefined && first.schedule.offBlockTime > start) {
    grounds.unshift(ground(first.flight.departureAirport.iataCode, null, first.schedule.offBlockTime));
  }

  return {
    now: nowAt,
    days,
    flights: timelineFlights,
    grounds,
    blockMinutes: timelineFlights.reduce((sum, flight) => sum + flight.blockMinutes, 0),
  };
}
