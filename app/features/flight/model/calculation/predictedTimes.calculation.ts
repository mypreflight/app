import type { BlockEventKey } from "~/features/flight/model/blockEvents.model";
import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import { type FilledSchedule, FlightStatus, type Timesheet } from "~/features/flight/model/flight.model";
import { MINUTE_MS } from "~/shared/lib/time";

const ALL_EVENTS: BlockEventKey[] = ["offBlockTime", "takeoffTime", "arrivalTime", "onBlockTime"];

const REPORTABLE_EVENTS: Partial<Record<FlightStatus, BlockEventKey[]>> = {
  [FlightStatus.CheckedIn]: ALL_EVENTS,
  [FlightStatus.BoardingStarted]: ALL_EVENTS,
  [FlightStatus.BoardingFinished]: ALL_EVENTS,
  [FlightStatus.TaxiingOut]: ["takeoffTime", "arrivalTime", "onBlockTime"],
  [FlightStatus.InCruise]: ["arrivalTime", "onBlockTime"],
  [FlightStatus.TaxiingIn]: ["onBlockTime"],
};

export function reportableEvents(status: FlightStatus): BlockEventKey[] {
  return REPORTABLE_EVENTS[status] ?? [];
}

export function currentBlockTimes(timesheet: Timesheet): FilledSchedule {
  return {
    offBlockTime: resolveBlockTime("offBlockTime", timesheet).time,
    takeoffTime: resolveBlockTime("takeoffTime", timesheet).time,
    arrivalTime: resolveBlockTime("arrivalTime", timesheet).time,
    onBlockTime: resolveBlockTime("onBlockTime", timesheet).time,
  };
}

function wholeMinutes(date: Date): number {
  return Math.floor(date.getTime() / MINUTE_MS);
}

export function changedBlockTimes(
  status: FlightStatus,
  current: FilledSchedule,
  entered: FilledSchedule,
): Partial<FilledSchedule> {
  const changed: Partial<FilledSchedule> = {};

  for (const key of reportableEvents(status)) {
    if (wholeMinutes(entered[key]) !== wholeMinutes(current[key])) {
      changed[key] = entered[key];
    }
  }

  return changed;
}
