import type { GroundHandlingService, GroundHandlingState } from "~/features/flight/model/flight.model";

export const LOCAL_GROUND_FEED_VERSION = 1;

export const LOCAL_GROUND_FEED_PATH = "/v1/ground-handling";

export const LOCAL_GROUND_FEED_POLL_MS = 2_000;

export const LOCAL_GROUND_FEED_BACKOFF_MS = 15_000;

export const LOCAL_GROUND_FEED_TIMEOUT_MS = 1_500;

export const LOCAL_GROUND_FEED_MAX_FAILURES = 3;

export type LocalGroundFeedCount = {
  done: number;
  total: number;
};

export type LocalGroundFeedHold = LocalGroundFeedCount & {
  hold: string;
  unit: string;
  trip: number | null;
  trips: number | null;
};

export type LocalGroundFeedService = {
  service: GroundHandlingService;
  state: GroundHandlingState;
  passengers: LocalGroundFeedCount | null;
  bagsPercent: number | null;
  holds: LocalGroundFeedHold[];
};

export type LocalGroundFeed = {
  flightId: string | null;
  services: LocalGroundFeedService[];
};

export enum LoopbackPermission {
  Granted = "granted",
  Prompt = "prompt",
  Denied = "denied",
  Unknown = "unknown",
}
