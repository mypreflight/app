import React, { type ReactNode } from "react";
import type { Flight } from "~/features/flight";
import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import { FiledRoute } from "~/features/route/components/FiledRoute/FiledRoute";
import { RouteTiming } from "~/features/route/components/RouteTiming";
import { useFiledRouteTokens } from "~/features/route/hooks/useFiledRouteTokens";
import { summariseTiming } from "~/features/route/model/calculation/routeTiming.calculation";
import {
  formatDistance,
  formatElapsed,
  formatTonnesFromKilograms,
} from "~/features/route/model/mapper/routeFigures.mapper";
import type { PlannedRoute } from "~/features/route/model/route.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import type { RouteSummary } from "~/features/route/model/routeInsights.model";
import type { AssignedRunways } from "~/features/runway/hooks/useAssignedRunways";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { FormattedAltitude } from "~/shared/ui/Display/FormattedAltitude";
import { StatBlock } from "~/shared/ui/Display/StatBlock";
import { CardHeader } from "~/shared/ui/Layout/CardHeader";
import { Container } from "~/shared/ui/Layout/Container";

type Props = {
  flight: Flight;
  route: PlannedRoute;
  summary: RouteSummary;
  runways: AssignedRunways;
  selectedOrdinal: number | null;
  onSelect: (ordinal: number) => void;
};

function cruiseLevelLabel(levelsFeet: number[]): string {
  return levelsFeet.length > 1 ? "Initial cruise altitude" : "Cruise altitude";
}

function cruiseLevelValue(levelsFeet: number[]): ReactNode {
  const initial = levelsFeet[0];

  return initial === undefined ? ABSENT : <FormattedAltitude feet={initial} />;
}

export function RoutePlanCard({ flight, route, summary, runways, selectedOrdinal, onSelect }: Props) {
  const departureRunway = runways.departure?.designator ?? null;
  const tokens = useFiledRouteTokens(flight, route, runways);

  const timing = summariseTiming(route, resolveBlockTime("takeoffTime", flight.timesheet).time);

  return (
    <Container padding="spacious" header={<CardHeader title="Planned route" />}>
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <StatBlock
          label="Distance"
          value={summary.totalDistanceNm === null ? ABSENT : formatDistance(summary.totalDistanceNm)}
          unit={summary.totalDistanceNm === null ? undefined : " nm"}
        />
        <StatBlock
          label="Time en route"
          value={summary.totalElapsedSeconds === null ? ABSENT : formatElapsed(summary.totalElapsedSeconds)}
        />
        <StatBlock
          label="Trip fuel"
          value={formatTonnesFromKilograms(summary.tripFuelKg)}
          unit={summary.tripFuelKg === null ? undefined : " t"}
        />
        <StatBlock
          label={cruiseLevelLabel(summary.cruiseLevelsFeet)}
          value={cruiseLevelValue(summary.cruiseLevelsFeet)}
        />
      </div>

      {tokens.length > 0 && (
        <div className="border-t border-gray-200 pt-4 dark:border-gray-800">
          <FigureLabel>Route</FigureLabel>
          <div className="mt-2">
            <FiledRoute tokens={tokens} selectedOrdinal={selectedOrdinal} onSelect={onSelect} />
          </div>
        </div>
      )}

      <div className="border-t border-gray-200 pt-4 dark:border-gray-800">
        <RouteTiming timing={timing} cruiseLevelsFeet={summary.cruiseLevelsFeet} departureRunway={departureRunway} />
      </div>
    </Container>
  );
}
