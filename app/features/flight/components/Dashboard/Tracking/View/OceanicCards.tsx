import { EtopsCard } from "~/features/flight/components/Dashboard/Tracking/Card/EtopsCard";
import { OceanicTrackCard } from "~/features/flight/components/Dashboard/Tracking/Card/OceanicTrackCard";
import type { SetEntryTime } from "~/features/flight/hooks/useOceanicEntry";
import { oceanicFixes } from "~/features/flight/model/calculation/routeMilestones.calculation";
import type { OceanicEntry } from "~/features/flight/model/oceanicEntry.model";
import type { MapAirport } from "~/features/flight/model/routeSearch.model";
import { useRouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import { hasEtopsContent } from "~/features/route/model/calculation/routeInsights.calculation";

type Props = {
  now: Date;
  isCurrent: boolean;
  entry: OceanicEntry | null;
  onSetEntry: SetEntryTime;
  airports: MapAirport[];
  openAirportId: string | null;
  onOpenAirport: (airportId: string | null) => void;
};

export function OceanicCards({ now, isCurrent, entry, onSetEntry, airports, openAirportId, onOpenAirport }: Props) {
  const { briefing, takeoffTime, expectedTakeoffTime } = useRouteBriefingState();

  if (briefing === null) {
    return null;
  }

  const { oceanicCrossing, etops, route } = briefing;

  return (
    <>
      <OceanicTrackCard
        crossing={oceanicCrossing}
        fixes={oceanicFixes(route.fixes, oceanicCrossing)}
        entry={entry}
        now={now}
        onSetEntry={onSetEntry}
        hasNextStep={isCurrent}
      />
      {etops !== null && hasEtopsContent(etops) && (
        <EtopsCard
          plan={etops}
          airports={airports}
          takeoff={takeoffTime ?? expectedTakeoffTime}
          now={now}
          openAirportId={openAirportId}
          onOpenAirport={onOpenAirport}
        />
      )}
    </>
  );
}
