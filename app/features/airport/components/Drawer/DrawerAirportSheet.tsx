import { useState } from "react";
import { LuArrowUpRight } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import { AirportAtisNow, type OwnRunway } from "~/features/airport/components/Briefing/AirportAtisNow";
import { AirportBriefingMap } from "~/features/airport/components/Briefing/AirportBriefingMap";
import { AirportNotamsBrief } from "~/features/airport/components/Briefing/AirportNotamsBrief";
import { AirportWeatherNow } from "~/features/airport/components/Briefing/AirportWeatherNow";
import { RunwayAssignActions } from "~/features/airport/components/Briefing/RunwayAssignActions";
import { StandAssignActions } from "~/features/airport/components/Briefing/StandAssignActions";
import { PinToggle } from "~/features/airport/components/Library/PinToggle";
import { type AirportBriefing, useAirportBriefing } from "~/features/airport/hooks/useAirportBriefings";
import { useAtisChoice } from "~/features/airport/hooks/useAtisChoice";
import type { PinnedAirport } from "~/features/airport/hooks/usePinnedAirports";
import { resolveWeatherSource } from "~/features/airport/model/calculation/airport.calculation";
import { type ClosureSource, ClosureSourceKind } from "~/features/airport/model/closure.model";
import { toReportedClosures } from "~/features/airport/model/mapper/reportedClosures.mapper";
import { metarWind } from "~/features/airport/model/mapper/wind.mapper";
import {
  flightRunwaysAt,
  flightStandsAt,
  flightUseOfAirport,
} from "~/features/flight/model/calculation/pinnedAirports.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import type { FlightUseOfAirport } from "~/features/flight/model/pinnedAirports.model";
import { toHuman } from "~/i18n/translate";
import { useNow } from "~/shared/hooks/useNow";
import { MINUTE_MS } from "~/shared/lib/time";
import { dateToTimezoneTime, getTimezoneAbbreviation } from "~/shared/ui/Date/FormattedTimezoneTime";

type Props = {
  airport: PinnedAirport;
  flight: Flight | null;
  onUnpin: () => void;
};

function roleWords(use: FlightUseOfAirport, flight: Flight): string {
  const role = toHuman.airport.onFlightType(use.role);
  const named = use.end === null ? role : `${role} airport`;

  return `${named} of ${flight.flightNumber}`;
}

function ownRunwayOf(briefing: AirportBriefing, use: FlightUseOfAirport | null): OwnRunway | null {
  const runway = briefing.runways.find(({ id }) => id === use?.runwayId);

  return runway === undefined || use?.end === null || use === null ? null : { runway, end: use.end };
}

function standNoteOf(briefing: AirportBriefing, use: FlightUseOfAirport | null): string | null {
  if (use === null || use.end === null) {
    return null;
  }

  const stand = briefing.parkingPositions.find(({ id }) => id === use.parkingPositionId);

  return stand === undefined ? "Your stand: not assigned" : `Your stand: ${stand.name}`;
}

type AskedSource = Pick<ClosureSource, "kind" | "id"> & {
  key: string;
};

type HeaderProps = {
  airport: PinnedAirport;
  briefing: AirportBriefing;
  flight: Flight | null;
  use: FlightUseOfAirport | null;
  onUnpin: () => void;
};

function SheetHeader({ airport, briefing, flight, use, onUnpin }: HeaderProps) {
  const now = useNow(MINUTE_MS);
  const timezone = briefing.airport?.timezone ?? null;

  return (
    <header className="flex items-center gap-4 border-b border-gray-200 px-6 py-3 dark:border-gray-800">
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 id="airport-drawer-title" className="truncate text-base font-semibold text-gray-900 dark:text-white">
          {airport.city.name}, {airport.country.name}
        </h2>
        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
          <span className="font-mono">{airport.icaoCode}</span>
          {use !== null && flight !== null && <> · {roleWords(use, flight)}</>}
          {timezone !== null && (
            <>
              {" "}
              · Local time{" "}
              <span className="font-mono text-gray-700 dark:text-gray-300">
                {dateToTimezoneTime(now, timezone)} {getTimezoneAbbreviation(now, timezone)}
              </span>
            </>
          )}
        </p>
      </div>
      <Link
        to={`/airports-library/${airport.id}`}
        viewTransition
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-900 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
      >
        Open in Airports library
        <LuArrowUpRight aria-hidden className="size-4" />
      </Link>
      <PinToggle code={airport.iataCode} pinned={true} onToggle={onUnpin} />
    </header>
  );
}

export function DrawerAirportSheet({ airport, flight, onUnpin }: Props) {
  const { user } = useAuth();
  const briefing = useAirportBriefing(airport.id);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [asked, setAsked] = useState<AskedSource | null>(null);
  const use = flightUseOfAirport(flight, airport.id);
  const stands = flightStandsAt(flight, airport.id);
  const flightRunways = flightRunwaysAt(flight, airport.id);
  const atis = useAtisChoice(briefing.weather, null);
  const reports = briefing.weather.status === "ready" ? briefing.weather.reports : [];
  const wind = metarWind(reports, resolveWeatherSource(user?.defaultWeatherSource));
  const runwaysInUse = {
    arrival: atis.current.flatMap((report) => report.arrivalRunways),
    departure: atis.current.flatMap((report) => report.departureRunways),
  };
  const closures = toReportedClosures(atis.current, briefing.closures);
  const openSource = ({ kind, id }: ClosureSource) => {
    setIsMapExpanded(false);
    setAsked({ kind, id, key: String(Date.now()) });
  };

  return (
    <div className="@container/drawer flex h-full min-h-0 flex-col">
      <SheetHeader airport={airport} briefing={briefing} flight={flight} use={use} onUnpin={onUnpin} />
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(18rem,1fr)] @7xl/drawer:grid-cols-[minmax(0,29rem)_minmax(0,28rem)_minmax(0,1fr)]">
        <div
          className={twMerge(
            "min-h-0 overflow-y-auto @7xl/drawer:contents",
            isMapExpanded && "hidden @7xl/drawer:hidden",
          )}
        >
          <div className="px-6 py-5 @7xl/drawer:min-h-0 @7xl/drawer:overflow-y-auto">
            <AirportWeatherNow weather={briefing.weather} />
          </div>
          <div className="flex flex-col gap-6 px-6 py-5 @7xl/drawer:min-h-0 @7xl/drawer:overflow-y-auto @7xl/drawer:ps-0">
            <AirportAtisNow
              weather={briefing.weather}
              choice={atis}
              runways={briefing.runways}
              ownRunway={ownRunwayOf(briefing, use)}
              notams={briefing.closures}
              asked={asked?.kind === ClosureSourceKind.Atis ? { reportId: asked.id, key: asked.key } : null}
            />
            <AirportNotamsBrief
              icaoCode={airport.icaoCode}
              notams={briefing.notams}
              closures={briefing.closures}
              asked={asked?.kind === ClosureSourceKind.Notam ? { notamId: asked.id, key: asked.key } : null}
            />
          </div>
        </div>
        <div
          className={twMerge(
            "min-h-0 border-s border-gray-200 dark:border-gray-800",
            isMapExpanded && "col-span-full border-s-0",
          )}
        >
          {briefing.airport === null ? (
            <div role="status" aria-busy="true" className="h-full animate-pulse bg-gray-100 dark:bg-gray-800">
              <span className="sr-only">Loading the airport map</span>
            </div>
          ) : (
            <AirportBriefingMap
              airport={briefing.airport}
              runways={briefing.runways}
              terminals={briefing.terminals}
              groundMap={briefing.groundMap}
              runwaysInUse={runwaysInUse}
              hasAtis={atis.current.length > 0}
              closures={closures}
              wind={wind}
              standNote={standNoteOf(briefing, use)}
              assignedStand={stands[0] ?? null}
              flightRunways={flightRunways}
              isExpanded={isMapExpanded}
              onOpenSource={openSource}
              onToggleExpand={() => setIsMapExpanded((value) => !value)}
              renderStandActions={
                flight === null || stands.length === 0
                  ? undefined
                  : (parkingPosition) => (
                      <StandAssignActions flight={flight} stands={stands} parkingPosition={parkingPosition} />
                    )
              }
              renderRunwayActions={
                flight === null || flightRunways.length === 0
                  ? undefined
                  : (runway) => <RunwayAssignActions flight={flight} runways={flightRunways} runway={runway} />
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
