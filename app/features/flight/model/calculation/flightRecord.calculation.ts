import { BLOCK_EVENTS, type BlockEventKey } from "~/features/flight/model/blockEvents.model";
import type { Loadsheets, Schedule, Timesheet } from "~/features/flight/model/flight.model";
import type { BlockEventRecord, FuelRecord, Punctuality } from "~/features/flight/model/flightRecord.model";
import { getTimeDifferenceInMinutes } from "~/shared/lib/time";

const ON_TIME_TOLERANCE_MINUTES = 5;

function actualOf(timesheet: Timesheet, key: BlockEventKey): Date | null {
  return (timesheet.actual as Schedule | undefined)?.[key] ?? null;
}

export function blockEventRecords(timesheet: Timesheet): BlockEventRecord[] {
  return BLOCK_EVENTS.map(({ key, label }) => {
    const actual = actualOf(timesheet, key);
    const scheduled = timesheet.scheduled[key];

    return {
      key,
      label,
      actual,
      scheduled,
      deltaMinutes: actual === null ? null : getTimeDifferenceInMinutes(scheduled, actual),
    };
  });
}

export function arrivalPunctuality(timesheet: Timesheet): Punctuality | null {
  const actual = actualOf(timesheet, "onBlockTime");

  if (actual === null) {
    return null;
  }

  const minutes = getTimeDifferenceInMinutes(timesheet.scheduled.onBlockTime, actual);

  if (Math.abs(minutes) <= ON_TIME_TOLERANCE_MINUTES) {
    return { kind: "on_time" };
  }

  return minutes > 0 ? { kind: "late", minutes } : { kind: "early", minutes: -minutes };
}

export function fuelRecord(actualFuelBurned: number | null, loadsheets: Loadsheets): FuelRecord {
  const plannedTrip = loadsheets.final?.fuel?.trip ?? loadsheets.preliminary?.fuel?.trip ?? null;

  return {
    burned: actualFuelBurned,
    plannedTrip,
    deltaTonnes: actualFuelBurned === null || plannedTrip === null ? null : actualFuelBurned - plannedTrip,
  };
}
