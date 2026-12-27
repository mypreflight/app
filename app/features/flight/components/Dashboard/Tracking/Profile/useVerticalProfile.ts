import { useMemo } from "react";
import { useAdsbData } from "~/features/adsb/hooks/useAdsbData";
import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import { hasFlownProfile, plannedProfile } from "~/features/flight/model/calculation/verticalProfile.calculation";
import type { Flight, FlightPathElement } from "~/features/flight/model/flight.model";
import type { PlannedPoint } from "~/features/flight/model/verticalProfile.model";
import { useRouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import type { PlannedRouteFix } from "~/features/route/model/route.model";

const NO_FIXES: PlannedRouteFix[] = [];

export type FlightVerticalProfile = {
  flight: Flight;
  path: FlightPathElement[];
  planned: PlannedPoint[];
  /** Whether there is a plan or a flown track to draw. */
  isDrawable: boolean;
};

export function useVerticalProfile(flight: Flight): FlightVerticalProfile {
  const { flightPath } = useAdsbData();
  const { briefing } = useRouteBriefingState();
  const fixes = briefing?.route.fixes ?? NO_FIXES;
  const { timesheet } = flight;
  const planned = useMemo(
    () => plannedProfile(fixes, resolveBlockTime("takeoffTime", timesheet).time),
    [fixes, timesheet],
  );

  return { flight, path: flightPath, planned, isDrawable: planned.length > 1 || hasFlownProfile(flightPath) };
}
