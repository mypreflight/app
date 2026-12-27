import { DAY_MS, latestAtUtcClockTime } from "~/shared/lib/time";

/** A clock time such as 1351 or 13:51, on whichever day puts it nearest to the plan. */
export function entryTimeNear(clockTime: string, planned: Date): Date | null {
  const before = latestAtUtcClockTime(clockTime, planned);
  if (before === null) {
    return null;
  }

  const after = new Date(before.getTime() + DAY_MS);

  return planned.getTime() - before.getTime() <= after.getTime() - planned.getTime() ? before : after;
}
