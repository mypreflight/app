import type { FilledSchedule, Schedule } from "~/features/flight/model/flight.model";

export function isFilledSchedule(schedule: Schedule | undefined): schedule is FilledSchedule {
  return (
    schedule !== undefined &&
    schedule.offBlockTime !== null &&
    schedule.takeoffTime !== null &&
    schedule.arrivalTime !== null &&
    schedule.onBlockTime !== null
  );
}
