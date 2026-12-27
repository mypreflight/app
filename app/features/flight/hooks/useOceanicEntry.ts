import { useMemo } from "react";
import { oceanicFixes } from "~/features/flight/model/calculation/routeMilestones.calculation";
import type { OceanicEntry, StoredEntryTime } from "~/features/flight/model/oceanicEntry.model";
import { useRouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import { timeOverFix } from "~/features/route/model/calculation/routeTiming.calculation";
import { fixName } from "~/features/route/model/mapper/fixName.mapper";
import { useLocalStorage } from "~/shared/hooks/useLocalStorage";

const STORAGE_KEY = "oceanic-entry-time";

/** Null puts the flight plan's time back. */
export type SetEntryTime = (at: Date | null) => void;

/** The oceanic entry of the flight, kept in this browser only. */
export function useOceanicEntry(flightId: string): [OceanicEntry | null, SetEntryTime] {
  const { briefing, takeoffTime, expectedTakeoffTime } = useRouteBriefingState();
  const [stored, setStored] = useLocalStorage<StoredEntryTime | null>(STORAGE_KEY, null);
  const entryFix = briefing === null ? undefined : oceanicFixes(briefing.route.fixes, briefing.oceanicCrossing).at(0);
  const takeoff = takeoffTime ?? expectedTakeoffTime;
  const setAt = stored?.flightId === flightId ? stored.at : null;

  const entry = useMemo((): OceanicEntry | null => {
    if (entryFix === undefined || takeoff === null) {
      return null;
    }

    const planned = timeOverFix(takeoff, entryFix.elapsedSeconds);

    return {
      fix: fixName(entryFix.ident),
      at: setAt === null ? planned : new Date(setAt),
      planned,
      isSetByPilot: setAt !== null,
    };
  }, [entryFix, takeoff, setAt]);

  return [entry, (at) => setStored(at === null ? null : { flightId, at: at.toISOString() })];
}
