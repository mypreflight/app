import {
  type GroundHandling,
  type GroundHandlingHold,
  GroundHandlingState,
  type GroundHandlings,
} from "~/features/flight/model/flight.model";
import type { LocalGroundFeed, LocalGroundFeedService } from "~/features/flight/model/localGroundFeed.model";

function liveHolds(stored: GroundHandlingHold[], live: LocalGroundFeedService["holds"]): GroundHandlingHold[] {
  if (live.length === 0) {
    return stored;
  }

  return live.map((hold) => ({
    ...hold,
    estimatedDoneAt: stored.find((candidate) => candidate.hold === hold.hold)?.estimatedDoneAt ?? null,
  }));
}

function withLiveCounts(stored: GroundHandling, live: LocalGroundFeedService): GroundHandling {
  return {
    ...stored,
    passengers:
      live.passengers === null
        ? stored.passengers
        : { ...live.passengers, estimatedDoneAt: stored.passengers?.estimatedDoneAt ?? null },
    bagsPercent: live.bagsPercent ?? stored.bagsPercent,
    holds: liveHolds(stored.holds, live.holds),
  };
}

export function withLocalGroundFeed(
  handlings: GroundHandlings,
  feed: LocalGroundFeed | null,
  flightId: string | null,
): GroundHandlings {
  if (feed === null || flightId === null || feed.flightId !== flightId) {
    return handlings;
  }

  const merged: GroundHandlings = { ...handlings };

  for (const live of feed.services) {
    const stored = merged[live.service];

    if (
      stored !== undefined &&
      stored.state === GroundHandlingState.Performing &&
      live.state === GroundHandlingState.Performing
    ) {
      merged[live.service] = withLiveCounts(stored, live);
    }
  }

  return merged;
}

export function isGroundHandlingRunning(handlings: GroundHandlings): boolean {
  return Object.values(handlings).some(
    (handling) => handling.state === GroundHandlingState.Requested || handling.state === GroundHandlingState.Performing,
  );
}
