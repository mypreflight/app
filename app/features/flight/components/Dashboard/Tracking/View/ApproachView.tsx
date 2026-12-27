import { useMemo } from "react";
import { useCurrentAtis } from "~/features/airport/hooks/useCurrentAtis";
import { useAirportGround } from "~/features/airport-map/hooks/useAirportGround";
import { FlightAlternateAirportsCard } from "~/features/flight/components/Airports/FlightAlternateAirportsCard";
import { BriefingAirportCard } from "~/features/flight/components/Briefing/Airport/BriefingAirportCard";
import { BriefingColumn, BriefingColumns } from "~/features/flight/components/Briefing/BriefingColumns";
import { AirportNotamsCard } from "~/features/flight/components/Dashboard/Tracking/Card/AirportNotamsCard";
import { LandingFuelCard } from "~/features/flight/components/Dashboard/Tracking/Card/LandingFuelCard";
import { MomentFigure } from "~/features/flight/components/Dashboard/Tracking/Card/MomentFigure";
import { PlannedApproach } from "~/features/flight/components/Dashboard/Tracking/Card/PlannedApproach";
import { NextStepRow } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/NextStepRow";
import type { TrackingPageProps } from "~/features/flight/components/Dashboard/Tracking/View/trackingPage";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import { plannedArrival, plannedLanding } from "~/features/flight/model/calculation/plannedApproach.calculation";
import { useRouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";

const TONNE = 1000;

type Props = TrackingPageProps & {
  topOfDescent: Date | null;
};

function ApproachCard({ flight, now, isCurrent, topOfDescent }: Omit<Props, "notices">) {
  const { diversion } = useTrackedFlight();
  const { briefing, endpoints } = useRouteBriefingState();
  const ground = useAirportGround(flight.destinationAirport.id);
  const atis = useCurrentAtis(flight.destinationAirport.id, "arrival");
  const arrival = useMemo(
    () => (briefing === null || endpoints === null ? null : plannedArrival(briefing.route, endpoints)),
    [briefing, endpoints],
  );
  const touchdown = resolveBlockTime("arrivalTime", flight.timesheet);

  return (
    <TintedCard title="Approach">
      {/* The plan leads to the airport a diverted flight has turned away from. */}
      {diversion === null ? (
        <PlannedApproach
          topOfDescent={topOfDescent}
          arrival={arrival}
          landing={ground === null ? null : plannedLanding(ground, flight.arrivalRunwayId, atis)}
          touchdown={touchdown}
          isReading={ground === null}
          now={now}
        />
      ) : (
        <MomentFigure event="Landing" moment={touchdown} now={now} />
      )}
      {isCurrent && <NextStepRow />}
    </TintedCard>
  );
}

/** Laid out like Preflight, with no map: the arrival airport on the left, what to watch for on the right. */
export function ApproachView({ flight, now, isCurrent, notices, topOfDescent }: Props) {
  const { diversion, loadsheets } = useTrackedFlight();
  const { briefing } = useRouteBriefingState();
  const fixes = briefing?.route.fixes ?? [];
  const loadsheet = loadsheets.final ?? loadsheets.preliminary;

  return (
    <div className="flex flex-col gap-3">
      {notices}
      <ApproachCard flight={flight} now={now} isCurrent={isCurrent} topOfDescent={topOfDescent} />
      <BriefingColumns>
        <BriefingColumn wide>
          <BriefingAirportCard end="arrival" />
        </BriefingColumn>
        <BriefingColumn>
          {fixes.length > 0 && (
            <LandingFuelCard
              title="Landing figures"
              fixes={fixes}
              zeroFuelWeightKg={loadsheet === null ? null : loadsheet.zeroFuelWeight * TONNE}
            />
          )}
          <AirportNotamsCard airport={diversion?.airport ?? flight.destinationAirport} />
          <FlightAlternateAirportsCard airports={flight.airports} />
        </BriefingColumn>
      </BriefingColumns>
    </div>
  );
}
