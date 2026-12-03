import {
  type GroundHandling,
  type GroundHandlingHold,
  GroundHandlingService,
  GroundHandlingState,
  type GroundHandlings,
} from "~/features/flight";

export type GroundHandlingScenario =
  | "estimate"
  | "estimating"
  | "finishingUp"
  | "requested"
  | "stale"
  | "completed"
  | "bypassed"
  | "freighter";

export const GROUND_HANDLING_SCENARIOS: GroundHandlingScenario[] = [
  "estimate",
  "estimating",
  "finishingUp",
  "requested",
  "stale",
  "completed",
  "bypassed",
  "freighter",
];

const SECOND = 1000;
const MINUTE = 60 * SECOND;

function at(offset: number): Date {
  return new Date(Date.now() + offset);
}

function hold(
  name: string,
  done: number,
  total: number,
  trip: number | null,
  trips: number | null,
  estimatedDoneAt: Date | null = null,
): GroundHandlingHold {
  return { hold: name, unit: "ULDs", done, total, trip, trips, estimatedDoneAt };
}

function base(flightId: string, service: GroundHandlingService): GroundHandling {
  return {
    flightId,
    service,
    state: GroundHandlingState.Performing,
    startedAt: at(-12 * MINUTE),
    lastSeenAt: at(-5 * SECOND),
    completedAt: null,
    passengers: null,
    bagsPercent: null,
    holds: [],
    estimatedCompletionAt: null,
  };
}

export function groundHandlingFixture(
  scenario: GroundHandlingScenario,
  service: GroundHandlingService = GroundHandlingService.Boarding,
  flightId = "flight",
): GroundHandling {
  const handling = base(flightId, service);

  switch (scenario) {
    case "estimate":
      return {
        ...handling,
        passengers: { done: 87, total: 180, estimatedDoneAt: at(9 * MINUTE) },
        bagsPercent: 60,
        holds: [hold("front", 12, 20, 3, 5, at(11 * MINUTE)), hold("rear", 16, 16, 4, 4)],
        estimatedCompletionAt: at(11 * MINUTE),
      };
    case "estimating":
      return {
        ...handling,
        startedAt: at(-90 * SECOND),
        passengers: { done: 2, total: 180, estimatedDoneAt: null },
        bagsPercent: 0,
        holds: [hold("front", 0, 20, 1, 5), hold("rear", 0, 16, 1, 4)],
      };
    case "finishingUp":
      return {
        ...handling,
        startedAt: at(-21 * MINUTE),
        passengers: { done: 180, total: 180, estimatedDoneAt: null },
        bagsPercent: 100,
        holds: [hold("front", 20, 20, 5, 5), hold("rear", 16, 16, 4, 4)],
      };
    case "requested":
      return { ...handling, state: GroundHandlingState.Requested, startedAt: at(-30 * SECOND) };
    case "stale":
      return {
        ...handling,
        lastSeenAt: at(-4 * MINUTE),
        passengers: { done: 64, total: 180, estimatedDoneAt: at(5 * MINUTE) },
        bagsPercent: 45,
        holds: [hold("front", 8, 20, 2, 5, at(7 * MINUTE)), hold("rear", 12, 16, 3, 4, at(3 * MINUTE))],
        estimatedCompletionAt: at(7 * MINUTE),
      };
    case "completed":
      return {
        ...handling,
        state: GroundHandlingState.Completed,
        startedAt: at(-24 * MINUTE),
        lastSeenAt: at(-3 * MINUTE),
        completedAt: at(-3 * MINUTE),
        passengers: { done: 180, total: 180, estimatedDoneAt: null },
        bagsPercent: 100,
        holds: [hold("front", 20, 20, 5, 5), hold("rear", 16, 16, 4, 4)],
      };
    case "bypassed":
      return {
        ...handling,
        state: GroundHandlingState.Bypassed,
        lastSeenAt: at(-2 * MINUTE),
        passengers: { done: 151, total: 180, estimatedDoneAt: null },
        bagsPercent: 90,
        holds: [hold("front", 18, 20, 5, 5), hold("rear", 16, 16, 4, 4)],
      };
    case "freighter":
      return {
        ...handling,
        passengers: { done: 2, total: 2, estimatedDoneAt: null },
        holds: [
          hold("main", 14, 30, 4, 8, at(16 * MINUTE)),
          hold("front", 9, 12, 3, 4, at(6 * MINUTE)),
          hold("rear", 10, 10, 3, 3),
        ],
        estimatedCompletionAt: at(16 * MINUTE),
      };
  }
}

export function groundHandlingsFixture(
  scenario: GroundHandlingScenario | null,
  service: GroundHandlingService,
  flightId: string,
): GroundHandlings {
  return scenario === null ? {} : { [service]: groundHandlingFixture(scenario, service, flightId) };
}
