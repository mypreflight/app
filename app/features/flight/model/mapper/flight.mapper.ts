import { isFilledSchedule } from "~/features/flight/model/calculation/schedule.calculation";
import type { FilledSchedule, Schedule, Timesheet } from "~/features/flight/model/flight.model";

const CREW_ROLE_LABELS: Record<string, string> = {
  cpt: "Captain",
  capt: "Captain",
  fo: "First officer",
  so: "Second officer",
  fe: "Flight engineer",
  rp: "Relief pilot",
  pu: "Purser",
  sfa: "Senior flight attendant",
  fa: "Flight attendant",
};

export function crewRoleLabel(role: string): string {
  return CREW_ROLE_LABELS[role] ?? role.toUpperCase();
}

function parseSchedule<T extends Schedule | FilledSchedule>(data: Record<string, string | null>): T {
  return {
    offBlockTime: data.offBlockTime ? new Date(data.offBlockTime) : null,
    takeoffTime: data.takeoffTime ? new Date(data.takeoffTime) : null,
    arrivalTime: data.arrivalTime ? new Date(data.arrivalTime) : null,
    onBlockTime: data.onBlockTime ? new Date(data.onBlockTime) : null,
  } as T;
}

type TimesheetResponse = {
  scheduled: Record<string, string>;
  estimated?: Record<string, string | null>;
  actual?: Record<string, string | null>;
  predicted?: Record<string, string | null>;
};

export function parseTimesheet(data: TimesheetResponse): Timesheet {
  const scheduled = parseSchedule<FilledSchedule>(data.scheduled);
  if (!isFilledSchedule(scheduled)) {
    throw new Error("Scheduled times must be fully populated");
  }

  return {
    scheduled,
    estimated: data.estimated ? parseSchedule<FilledSchedule>(data.estimated) : undefined,
    actual: data.actual ? parseSchedule<Schedule>(data.actual) : undefined,
    predicted: data.predicted ? parseSchedule<Schedule>(data.predicted) : undefined,
  };
}
