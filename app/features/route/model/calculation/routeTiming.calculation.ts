import { cruiseFixes } from "~/features/route/model/calculation/routeStages.calculation";
import type { PlannedRoute } from "~/features/route/model/route.model";
import type { FlightTiming } from "~/features/route/model/routeTiming.model";
import { MINUTE_MS } from "~/shared/lib/time";

export function timeOverFix(takeoff: Date, elapsedSeconds: number): Date {
  const takeoffMinute = Math.floor(takeoff.getTime() / MINUTE_MS) * MINUTE_MS;

  return new Date(takeoffMinute + Math.round(elapsedSeconds / 60) * MINUTE_MS);
}

export function summariseTiming(route: PlannedRoute, takeoff: Date): FlightTiming {
  const cruise = cruiseFixes(route.fixes);
  const entry = cruise.at(0) ?? null;
  const exit = cruise.at(-1) ?? null;
  const landingSeconds = route.fixes.at(-1)?.elapsedSeconds ?? null;

  return {
    takeoff,
    topOfClimb:
      entry === null ? null : { at: timeOverFix(takeoff, entry.elapsedSeconds), offsetSeconds: entry.elapsedSeconds },
    cruiseSeconds: entry === null || exit === null ? null : exit.elapsedSeconds - entry.elapsedSeconds,
    topOfDescent:
      exit === null || landingSeconds === null
        ? null
        : { at: timeOverFix(takeoff, exit.elapsedSeconds), offsetSeconds: landingSeconds - exit.elapsedSeconds },
  };
}
