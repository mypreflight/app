import { useState } from "react";
import { useAdsbData } from "~/features/adsb/hooks/useAdsbData";
import { TrackingMap } from "~/features/flight/components/Dashboard/Tracking/Map/TrackingMap";
import { CruiseCards } from "~/features/flight/components/Dashboard/Tracking/View/CruiseCards";
import { MapViewLayout } from "~/features/flight/components/Dashboard/Tracking/View/MapViewLayout";
import { OceanicCards } from "~/features/flight/components/Dashboard/Tracking/View/OceanicCards";
import type { TrackingPageProps } from "~/features/flight/components/Dashboard/Tracking/View/trackingPage";
import type { Lift } from "~/features/flight/components/Dashboard/Tracking/View/viewLeaving";
import { useMapAirports } from "~/features/flight/hooks/useMapAirports";
import type { SetEntryTime } from "~/features/flight/hooks/useOceanicEntry";
import type { OceanicEntry } from "~/features/flight/model/oceanicEntry.model";
import type { RouteMilestones } from "~/features/flight/model/trackingView.model";
import { useRouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import { hasEtopsRings } from "~/shared/lib/flightData";

type Props = TrackingPageProps & {
  isOceanic: boolean;
  milestones: RouteMilestones;
  entry: OceanicEntry | null;
  onSetEntry: SetEntryTime;
  lift: Lift | null;
  /** The map enters alone; its cards follow once the flight has been read. */
  isEntering: boolean;
};

/** Cruise and the ocean crossing share one map, which moves between the two instead of being drawn again. */
export function EnRouteView({
  flight,
  now,
  isCurrent,
  notices,
  isOceanic,
  milestones,
  entry,
  onSetEntry,
  lift,
  isEntering,
}: Props) {
  const { briefing } = useRouteBriefingState();
  const { flightPath } = useAdsbData();
  const airports = useMapAirports();
  const [openAirportId, setOpenAirportId] = useState<string | null>(null);
  const [wasOceanic, setWasOceanic] = useState(isOceanic);
  const aircraft = flightPath.at(-1) ?? null;

  if (wasOceanic !== isOceanic) {
    setWasOceanic(isOceanic);
    setOpenAirportId(null);
  }

  return (
    <MapViewLayout
      label={isOceanic ? "Oceanic briefing" : "Cruise briefing"}
      isEntering={isEntering}
      map={
        <TrackingMap
          flight={flight}
          isCrossing={isOceanic}
          // A flight with ETOPS but no ocean has no Oceanic view to find its diversion airports on.
          hasPlaces={isOceanic || (hasEtopsRings(briefing) && !milestones.hasOceanicSector)}
          airports={airports}
          openAirportId={openAirportId}
          onOpenAirport={setOpenAirportId}
          lift={lift}
        />
      }
    >
      {!isEntering && notices}
      {!isEntering &&
        (isOceanic ? (
          <OceanicCards
            now={now}
            isCurrent={isCurrent}
            entry={entry}
            onSetEntry={onSetEntry}
            airports={airports.etops}
            openAirportId={openAirportId}
            onOpenAirport={setOpenAirportId}
          />
        ) : (
          <CruiseCards flight={flight} now={now} isCurrent={isCurrent} aircraft={aircraft} milestones={milestones} />
        ))}
    </MapViewLayout>
  );
}
