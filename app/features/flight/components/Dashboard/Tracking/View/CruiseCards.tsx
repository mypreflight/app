import { CardFigure, FigureTile } from "~/features/flight/components/Dashboard/Tracking/Card/CardFigure";
import { FixTable } from "~/features/flight/components/Dashboard/Tracking/Card/FixTable";
import { LandingFuelCard } from "~/features/flight/components/Dashboard/Tracking/Card/LandingFuelCard";
import { NearestAirportsCard } from "~/features/flight/components/Dashboard/Tracking/Card/NearestAirportsCard";
import { StatusCard } from "~/features/flight/components/Dashboard/Tracking/Card/StatusCard";
import { TimeAhead } from "~/features/flight/components/Dashboard/Tracking/Card/TimeAhead";
import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import { enRouteFixes } from "~/features/flight/model/calculation/routeMilestones.calculation";
import type { Flight, FlightPathElement } from "~/features/flight/model/flight.model";
import type { RouteMilestones } from "~/features/flight/model/trackingView.model";
import { useRouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import { timeOverFix } from "~/features/route/model/calculation/routeTiming.calculation";
import { formatWind } from "~/features/route/model/mapper/routeFigures.mapper";
import type { PlannedRouteFix } from "~/features/route/model/route.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import { FormattedAltitude } from "~/shared/ui/Display/FormattedAltitude";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";

const FIXES_SHOWN = 6;

function nextFixIndex(fixes: PlannedRouteFix[], takeoff: Date | null, now: Date): number {
  if (takeoff === null) {
    return 0;
  }

  const index = fixes.findIndex(({ elapsedSeconds }) => timeOverFix(takeoff, elapsedSeconds) > now);

  return index === -1 ? fixes.length : index;
}

/** The fix just passed and the ones after it, a full table of them to the end. */
function fixesAround(fixes: PlannedRouteFix[], nextIndex: number): PlannedRouteFix[] {
  const start = Math.max(0, Math.min(nextIndex - 1, fixes.length - FIXES_SHOWN));

  return fixes.slice(start, start + FIXES_SHOWN);
}

type Props = {
  flight: Flight;
  now: Date;
  isCurrent: boolean;
  aircraft: FlightPathElement | null;
  milestones: RouteMilestones;
};

export function CruiseCards({ flight, now, isCurrent, aircraft, milestones }: Props) {
  const { briefing, takeoffTime } = useRouteBriefingState();
  const planned = briefing?.route.fixes ?? [];
  const fixes = enRouteFixes(planned);
  const nextIndex = nextFixIndex(fixes, takeoffTime, now);
  const wind = fixes[nextIndex]?.wind ?? null;
  const isAirborne = takeoffTime !== null && (flight.timesheet.actual?.arrivalTime ?? null) === null;
  const { topOfDescent } = milestones;
  const hasDescentAhead = topOfDescent !== null && topOfDescent > now;

  return (
    <>
      <StatusCard
        title="In cruise"
        next={{ event: "Landing", moment: resolveBlockTime("arrivalTime", flight.timesheet) }}
        ahead={hasDescentAhead && <TimeAhead label="Top of descent" at={topOfDescent} now={now} isLarge />}
        now={now}
        hasNextStep={isCurrent}
      >
        {isAirborne && aircraft !== null && (
          <FigureTile>
            <CardFigure
              label="Level"
              value={aircraft.altitude === undefined ? ABSENT : <FormattedAltitude feet={aircraft.altitude} />}
            />
            <CardFigure
              label="Ground speed"
              value={aircraft.groundSpeed === undefined ? ABSENT : Math.round(aircraft.groundSpeed)}
              unit={aircraft.groundSpeed === undefined ? undefined : "kt"}
            />
            <CardFigure label="Forecast wind" value={wind === null ? ABSENT : formatWind(wind.direction, wind.speed)} />
          </FigureTile>
        )}
      </StatusCard>
      {fixes.length > 0 && (
        <TintedCard title="Next fixes">
          <FixTable fixes={fixesAround(fixes, nextIndex)} now={now} />
        </TintedCard>
      )}
      {planned.length > 0 && <LandingFuelCard title="Fuel" fixes={planned} />}
      {isAirborne && aircraft !== null && <NearestAirportsCard aircraft={aircraft} />}
    </>
  );
}
