import React from "react";
import { GroundHandlingEstimate } from "~/features/flight/components/Dashboard/Tracking/Progress/GroundHandlingEstimate";
import { PhaseCountdown } from "~/features/flight/components/Dashboard/Tracking/Progress/PhaseCountdown";
import { TimeCertaintyMark } from "~/features/flight/components/Dashboard/Tracking/TimeCertaintyMark";
import type { BlockEventKey } from "~/features/flight/model/blockEvents.model";
import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import { isBeforeOffBlock } from "~/features/flight/model/calculation/flightPhase.calculation";
import { type Flight, FlightStatus, type GroundHandlings } from "~/features/flight/model/flight.model";
import { durationMinutes, formatDuration } from "~/shared/lib/time";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

const EVENT_LABELS: Record<BlockEventKey, string> = {
  offBlockTime: "Off-block",
  takeoffTime: "Takeoff",
  arrivalTime: "Arrival",
  onBlockTime: "On-block",
};

const NEXT_EVENTS: Partial<Record<FlightStatus, BlockEventKey>> = {
  [FlightStatus.TaxiingOut]: "takeoffTime",
  [FlightStatus.InCruise]: "arrivalTime",
  [FlightStatus.TaxiingIn]: "onBlockTime",
};

function nextEvent(status: FlightStatus): BlockEventKey | null {
  return isBeforeOffBlock(status) ? "offBlockTime" : (NEXT_EVENTS[status] ?? null);
}

function durationOrDash(start: Date | null | undefined, end: Date | null | undefined): string {
  return start && end ? formatDuration(durationMinutes(start, end)) : "—";
}

type Props = {
  flight: Flight;
  groundHandling: GroundHandlings;
  className?: string;
};

export function PhaseMetrics({ flight, groundHandling, className }: Props) {
  const { scheduled, actual } = flight.timesheet;
  const event = nextEvent(flight.status);
  const estimate = (
    <GroundHandlingEstimate groundHandling={groundHandling} status={flight.status} serviceType={flight.serviceType} />
  );

  if (event !== null) {
    return (
      <div className={className}>
        <PhaseCountdown event={EVENT_LABELS[event]} target={resolveBlockTime(event, flight.timesheet)} />
        {estimate}
      </div>
    );
  }

  return (
    <div className={className}>
      <FigureLabel>Block time</FigureLabel>
      <span className="mt-1 block font-mono text-3xl font-bold leading-none tabular-nums text-gray-900 dark:text-gray-100">
        {durationOrDash(actual?.offBlockTime, actual?.onBlockTime)}
      </span>
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-500 dark:text-gray-400">
        <span className="whitespace-nowrap">
          Air time{" "}
          <span className="font-mono tabular-nums text-gray-700 dark:text-gray-200">
            {durationOrDash(actual?.takeoffTime, actual?.arrivalTime)}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <TimeCertaintyMark certainty="scheduled" />
          <span className="font-mono tabular-nums text-gray-700 dark:text-gray-200">
            {durationOrDash(scheduled.offBlockTime, scheduled.onBlockTime)}
          </span>
        </span>
      </div>
      {estimate}
    </div>
  );
}
