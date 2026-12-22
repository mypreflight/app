import { Button } from "flowbite-react";
import { useState } from "react";
import { LuCircleCheck } from "react-icons/lu";
import { useToast } from "~/app-state/useToast";
import type { AtisEnd } from "~/features/airport/model/atis.model";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import type { Flight } from "~/features/flight/model/flight.model";
import type { FlightRunway } from "~/features/flight/model/pinnedAirports.model";
import { canChangeArrivalRunway, canChangeDepartureRunway } from "~/features/flight/model/policy/flight.policy";
import type { Runway } from "~/features/runway";
import { useApi } from "~/shared/api/useApi";

type Props = {
  flight: Flight;
  runways: FlightRunway[];
  runway: Runway;
};

const KIND: Record<AtisEnd, string> = {
  departure: "Departure",
  arrival: "Arrival",
};

const LOCKED_AFTER: Record<AtisEnd, string> = {
  departure: "off-block",
  arrival: "landing",
};

function divertingAway(end: AtisEnd, flight: Flight): boolean {
  return end === "arrival" && flight.isFlightDiverted;
}

function lockReason(end: AtisEnd, flight: Flight): string {
  return divertingAway(end, flight)
    ? `${KIND[end]} runway can't be changed while diverting.`
    : `${KIND[end]} runway can't be changed after ${LOCKED_AFTER[end]}.`;
}

function changeable(end: AtisEnd, flight: Flight): boolean {
  if (divertingAway(end, flight)) {
    return false;
  }

  return end === "departure" ? canChangeDepartureRunway(flight.status) : canChangeArrivalRunway(flight.status);
}

export function RunwayAssignActions({ flight, runways, runway }: Props) {
  const { flightService } = useApi();
  const { refresh } = useCurrentFlight();
  const { success, error } = useToast();
  const [saving, setSaving] = useState<AtisEnd | null>(null);

  const assign = async (end: AtisEnd) => {
    setSaving(end);
    try {
      await (end === "departure"
        ? flightService.assignDepartureRunway(flight.id, runway.id)
        : flightService.assignArrivalRunway(flight.id, runway.id));
      await refresh();
      success(`${KIND[end]} runway updated.`);
    } catch {
      error(`Failed to update ${KIND[end].toLowerCase()} runway. Try again.`);
    } finally {
      setSaving(null);
    }
  };

  return (
    <ul className="flex flex-col gap-1">
      {runways.map(({ end, runwayId }) => (
        <li key={end}>
          {runwayId === runway.id ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-gray-900 dark:text-white">
              <LuCircleCheck aria-hidden className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              Your {KIND[end].toLowerCase()} runway on {flight.flightNumber}
            </p>
          ) : changeable(end, flight) ? (
            <Button
              color="alternative"
              size="xs"
              className="w-full"
              disabled={saving !== null}
              onClick={() => assign(end)}
            >
              {saving === end ? "Saving…" : `Set as ${KIND[end].toLowerCase()} runway`}
            </Button>
          ) : (
            <p className="text-xs text-gray-600 dark:text-gray-300">{lockReason(end, flight)}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
