import { Button } from "flowbite-react";
import { useState } from "react";
import { LuCircleCheck } from "react-icons/lu";
import { useToast } from "~/app-state/useToast";
import type { AtisEnd } from "~/features/airport/model/atis.model";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import type { Flight } from "~/features/flight/model/flight.model";
import type { FlightStand } from "~/features/flight/model/pinnedAirports.model";
import {
  canChangeArrivalParkingPosition,
  canChangeDepartureParkingPosition,
} from "~/features/flight/model/policy/flight.policy";
import type { ParkingPosition } from "~/features/parking-position";
import { useApi } from "~/shared/api/useApi";

type Props = {
  flight: Flight;
  stands: FlightStand[];
  parkingPosition: ParkingPosition;
};

const KIND: Record<AtisEnd, string> = {
  departure: "Departure",
  arrival: "Arrival",
};

const LOCKED_AFTER: Record<AtisEnd, string> = {
  departure: "boarding starts",
  arrival: "on-block",
};

function divertingAway(end: AtisEnd, flight: Flight): boolean {
  return end === "arrival" && flight.isFlightDiverted;
}

function lockReason(end: AtisEnd, flight: Flight): string {
  return divertingAway(end, flight)
    ? `${KIND[end]} stand can't be changed while diverting.`
    : `${KIND[end]} stand can't be changed after ${LOCKED_AFTER[end]}.`;
}

function changeable(end: AtisEnd, flight: Flight): boolean {
  if (divertingAway(end, flight)) {
    return false;
  }

  return end === "departure"
    ? canChangeDepartureParkingPosition(flight.status)
    : canChangeArrivalParkingPosition(flight.status);
}

export function StandAssignActions({ flight, stands, parkingPosition }: Props) {
  const { flightService } = useApi();
  const { refresh } = useCurrentFlight();
  const { success, error } = useToast();
  const [saving, setSaving] = useState<AtisEnd | null>(null);

  const assign = async (end: AtisEnd) => {
    setSaving(end);
    try {
      await (end === "departure"
        ? flightService.assignDepartureParkingPosition(flight.id, parkingPosition.id)
        : flightService.assignArrivalParkingPosition(flight.id, parkingPosition.id));
      await refresh();
      success(`${KIND[end]} parking stand updated.`);
    } catch {
      error(`Failed to update ${KIND[end].toLowerCase()} parking stand. Try again.`);
    } finally {
      setSaving(null);
    }
  };

  return (
    <ul className="flex flex-col gap-1">
      {stands.map(({ end, parkingPositionId }) => (
        <li key={end}>
          {parkingPositionId === parkingPosition.id ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-gray-900 dark:text-white">
              <LuCircleCheck aria-hidden className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              Your {KIND[end].toLowerCase()} stand on {flight.flightNumber}
            </p>
          ) : changeable(end, flight) ? (
            <Button
              color="alternative"
              size="xs"
              className="w-full"
              disabled={saving !== null}
              onClick={() => assign(end)}
            >
              {saving === end ? "Saving…" : `Set as ${KIND[end].toLowerCase()} stand`}
            </Button>
          ) : (
            <p className="text-xs text-gray-600 dark:text-gray-300">{lockReason(end, flight)}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
