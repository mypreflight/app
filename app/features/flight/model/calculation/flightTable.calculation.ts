import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import { type Flight, FlightPhase, FlightStatus } from "~/features/flight/model/flight.model";
import { FlightFlag } from "~/features/flight/model/flightListQuery.model";
import { durationMinutes } from "~/shared/lib/time";
import type { StatusTone } from "~/shared/ui/DataTable/dataTable.model";

export type FlightStatusGroup = {
  label: string;
  statuses: FlightStatus[];
};

const PLANNED: FlightStatusGroup = { label: "Planned", statuses: [FlightStatus.Created, FlightStatus.Ready] };

const ONGOING: FlightStatusGroup[] = [
  {
    label: "At the gate",
    statuses: [FlightStatus.CheckedIn, FlightStatus.BoardingStarted, FlightStatus.BoardingFinished],
  },
  { label: "Off block", statuses: [FlightStatus.TaxiingOut, FlightStatus.InCruise, FlightStatus.TaxiingIn] },
  {
    label: "On block",
    statuses: [FlightStatus.OnBlock, FlightStatus.OffboardingStarted, FlightStatus.OffboardingFinished],
  },
];

const FINISHED: FlightStatusGroup = { label: "Finished", statuses: [FlightStatus.Closed, FlightStatus.Cancelled] };

export const FLIGHT_FLAGS = [FlightFlag.Emergency, FlightFlag.Diverted, FlightFlag.Delayed];

const TONES: Record<FlightStatus, StatusTone> = {
  [FlightStatus.Created]: "gray",
  [FlightStatus.Ready]: "indigo",
  [FlightStatus.CheckedIn]: "indigo",
  [FlightStatus.BoardingStarted]: "indigo",
  [FlightStatus.BoardingFinished]: "indigo",
  [FlightStatus.TaxiingOut]: "sky",
  [FlightStatus.InCruise]: "sky",
  [FlightStatus.TaxiingIn]: "sky",
  [FlightStatus.OnBlock]: "green",
  [FlightStatus.OffboardingStarted]: "green",
  [FlightStatus.OffboardingFinished]: "green",
  [FlightStatus.Closed]: "gray",
  [FlightStatus.Cancelled]: "hollow",
};

const PLANE_AT: Partial<Record<FlightStatus, number>> = {
  [FlightStatus.CheckedIn]: 0,
  [FlightStatus.BoardingStarted]: 0,
  [FlightStatus.BoardingFinished]: 0,
  [FlightStatus.TaxiingOut]: 0.14,
  [FlightStatus.InCruise]: 0.5,
  [FlightStatus.TaxiingIn]: 0.86,
};

const ARRIVED = [
  FlightStatus.OnBlock,
  FlightStatus.OffboardingStarted,
  FlightStatus.OffboardingFinished,
  FlightStatus.Closed,
];

export function statusGroupsOf(phase: FlightPhase): FlightStatusGroup[] {
  if (phase === FlightPhase.Upcoming) return [PLANNED];

  return phase === FlightPhase.Ongoing ? ONGOING : [FINISHED];
}

export function statusValuesOf(phase: FlightPhase): string[] {
  return [...statusGroupsOf(phase).flatMap(({ statuses }) => statuses), ...FLIGHT_FLAGS];
}

export function statusToneOf(status: FlightStatus): StatusTone {
  return TONES[status];
}

export function planePositionOf(status: FlightStatus): number | null {
  return PLANE_AT[status] ?? null;
}

export function hasArrived(status: FlightStatus): boolean {
  return ARRIVED.includes(status);
}

export function expectedBlockMinutesOf({ timesheet }: Flight): number {
  return durationMinutes(
    resolveBlockTime("offBlockTime", timesheet).time,
    resolveBlockTime("onBlockTime", timesheet).time,
  );
}

export function flagOf(flight: Flight): FlightFlag | null {
  if (flight.hasActiveEmergency) return FlightFlag.Emergency;
  if (flight.isFlightDiverted) return FlightFlag.Diverted;

  return flight.isOffBlockDelayed ? FlightFlag.Delayed : null;
}
