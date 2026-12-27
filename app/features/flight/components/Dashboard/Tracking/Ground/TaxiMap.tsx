import { useCallback, useState } from "react";
import { useAuth } from "~/app-state/useAuth";
import { resolveWeatherSource } from "~/features/airport";
import { AirportBriefingMap } from "~/features/airport/components/Briefing/AirportBriefingMap";
import { useAirportWeather } from "~/features/airport/hooks/useAirportWeather";
import { useAtisChoice } from "~/features/airport/hooks/useAtisChoice";
import { useReportedClosures } from "~/features/airport/hooks/useReportedClosures";
import type { Airport } from "~/features/airport/model/airport.model";
import type { AtisEnd, RunwaysInUse } from "~/features/airport/model/atis.model";
import { runwaysInUse } from "~/features/airport/model/calculation/atis.calculation";
import { metarWind } from "~/features/airport/model/mapper/wind.mapper";
import type { AirportGround } from "~/features/airport-map/hooks/useAirportGround";
import { GroundSearch } from "~/features/flight/components/Dashboard/Tracking/Ground/GroundSearch";
import { OwnAircraft } from "~/features/flight/components/Dashboard/Tracking/Ground/OwnAircraft";
import {
  FoundOnGround,
  PullBack,
  WholeAirport,
} from "~/features/flight/components/Dashboard/Tracking/Ground/TaxiMapCamera";
import { useIsViewLeaving } from "~/features/flight/components/Dashboard/Tracking/View/viewLeaving";
import { flightRunwaysAt, flightStandsAt } from "~/features/flight/model/calculation/pinnedAirports.calculation";
import type { Flight, FlightPathElement } from "~/features/flight/model/flight.model";
import type { FoundGround } from "~/features/flight/model/groundSearch.model";
import { MapFilterChoice } from "~/shared/ui/Map/MapFilterChoice";

type Follows = "aircraft" | "airport" | "off";

const FOLLOWS: { value: Follows; label: string }[] = [
  { value: "aircraft", label: "My aircraft" },
  { value: "airport", label: "Whole airport" },
  { value: "off", label: "Off" },
];

const NO_RUNWAYS_IN_USE: RunwaysInUse = { arrival: [], departure: [] };

type Props = {
  airport: Airport;
  ground: AirportGround | null;
  flight: Flight;
  end: AtisEnd;
  /** What the aircraft has taxied here, its position now last; empty while it is not on this ground. */
  path: FlightPathElement[];
  /** Makes a stand found in the search the arrival stand; null where it can only be shown. */
  onSelectStand?: ((standId: string) => void) | null;
};

type DrawnProps = Props & {
  ground: AirportGround;
};

function DrawnTaxiMap({ airport, ground, flight, end, path, onSelectStand = null }: DrawnProps) {
  const { user } = useAuth();
  const isLeaving = useIsViewLeaving();
  const weather = useAirportWeather(airport.id);
  const atis = useAtisChoice(weather, end);
  const closures = useReportedClosures(airport.id);
  const [follows, setFollows] = useState<Follows>("aircraft");
  const [wholeAirportAsked, setWholeAirportAsked] = useState(0);
  const [found, setFound] = useState<FoundGround | null>(null);
  const letGo = useCallback(() => setFollows("off"), []);
  const report = atis.current[0] ?? null;
  const stand = flightStandsAt(flight, airport.id).find((each) => each.end === end) ?? null;
  const hasAircraft = path.length > 0;
  const showFound = (next: FoundGround | null) => {
    if (next !== null) setFollows("off");
    setFound(next);
  };
  const follow = (next: Follows) => {
    setFollows(next);
    if (next === "airport") setWholeAirportAsked((times) => times + 1);
  };

  return (
    <AirportBriefingMap
      airport={airport}
      runways={ground.records.runways}
      terminals={ground.records.terminals}
      groundMap={ground.map}
      runwaysInUse={
        report === null
          ? NO_RUNWAYS_IN_USE
          : { arrival: runwaysInUse(report, "arrival"), departure: runwaysInUse(report, "departure") }
      }
      hasAtis={report !== null}
      closures={closures}
      wind={
        weather.status === "ready" ? metarWind(weather.reports, resolveWeatherSource(user?.defaultWeatherSource)) : null
      }
      standNote={null}
      assignedStand={stand}
      flightRunways={flightRunwaysAt(flight, airport.id)}
      search={
        <GroundSearch
          ground={ground}
          assignedStandId={stand?.parkingPositionId ?? null}
          onSelectStand={onSelectStand}
          onFound={showFound}
        />
      }
      follow={
        hasAircraft ? <MapFilterChoice title="Follow" value={follows} options={FOLLOWS} onChange={follow} /> : undefined
      }
    >
      {hasAircraft && <OwnAircraft path={path} isFollowed={follows === "aircraft" && !isLeaving} onLetGo={letGo} />}
      <FoundOnGround found={found} />
      <WholeAirport shape={airport.shape ?? []} asked={wholeAirportAsked} />
      <PullBack />
    </AirportBriefingMap>
  );
}

/** MyPreflight Map as the taxi views show it: the airport with the pilot's stand, runway and aircraft. */
export function TaxiMap({ ground, ...props }: Props) {
  if (ground === null) {
    return <div className="h-full w-full animate-pulse bg-gray-100 motion-reduce:animate-none dark:bg-gray-900" />;
  }

  return <DrawnTaxiMap ground={ground} {...props} />;
}
