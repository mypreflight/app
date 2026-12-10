import { GroundHandlingService, GroundHandlingState } from "~/features/flight/model/flight.model";
import {
  LOCAL_GROUND_FEED_VERSION,
  type LocalGroundFeed,
  type LocalGroundFeedCount,
  type LocalGroundFeedHold,
  type LocalGroundFeedService,
} from "~/features/flight/model/localGroundFeed.model";

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function countOf(value: unknown): LocalGroundFeedCount | null {
  if (!isObject(value) || !isCount(value.done) || !isCount(value.total)) {
    return null;
  }

  return { done: value.done, total: value.total };
}

function optionalCountOf(value: unknown): number | null {
  return isCount(value) ? value : null;
}

function holdOf(value: unknown): LocalGroundFeedHold[] {
  const count = countOf(value);

  if (!isObject(value) || count === null || typeof value.hold !== "string" || typeof value.unit !== "string") {
    return [];
  }

  return [
    {
      ...count,
      hold: value.hold,
      unit: value.unit,
      trip: optionalCountOf(value.trip),
      trips: optionalCountOf(value.trips),
    },
  ];
}

function serviceOf(value: unknown): LocalGroundFeedService[] {
  if (!isObject(value)) {
    return [];
  }

  const service = Object.values(GroundHandlingService).find((candidate) => candidate === value.service);
  const state = Object.values(GroundHandlingState).find((candidate) => candidate === value.state);

  if (service === undefined || state === undefined) {
    return [];
  }

  const bagsPercent = optionalCountOf(value.bagsPercent);

  return [
    {
      service,
      state,
      passengers: countOf(value.passengers),
      bagsPercent: bagsPercent !== null && bagsPercent <= 100 ? bagsPercent : null,
      holds: Array.isArray(value.holds) ? value.holds.flatMap(holdOf) : [],
    },
  ];
}

export function parseLocalGroundFeed(body: unknown): LocalGroundFeed | null {
  if (!isObject(body) || body.version !== LOCAL_GROUND_FEED_VERSION || !Array.isArray(body.services)) {
    return null;
  }

  return {
    flightId: typeof body.flightId === "string" ? body.flightId : null,
    services: body.services.flatMap(serviceOf),
  };
}
