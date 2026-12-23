import type { Route } from ".react-router/types/app/routes/pilot/airports/+types/AirportPreviewLayout";
import React, { useCallback, useMemo, useState } from "react";
import { Outlet, useLoaderData, useLocation } from "react-router";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import type { AirportWeatherReport } from "~/features/airport";
import { AirportAtisNow } from "~/features/airport/components/Briefing/AirportAtisNow";
import { AirportBriefingMap } from "~/features/airport/components/Briefing/AirportBriefingMap";
import { AirportNotamsBrief } from "~/features/airport/components/Briefing/AirportNotamsBrief";
import { AirportWeatherNow } from "~/features/airport/components/Briefing/AirportWeatherNow";
import { RunwayAssignActions } from "~/features/airport/components/Briefing/RunwayAssignActions";
import { StandAssignActions } from "~/features/airport/components/Briefing/StandAssignActions";
import type { AirportPreviewContext } from "~/features/airport/components/Library/airportPreviewContext";
import { LibraryAirportHeader } from "~/features/airport/components/Library/LibraryAirportHeader";
import { AirportSectionTabs } from "~/features/airport/components/Management/AirportSectionTabs";
import { sectionItemCount } from "~/features/airport/components/Management/airportManagementContext";
import { filterAirportSection } from "~/features/airport/components/Management/airportSectionFilters";
import {
  AIRPORT_LIBRARY_BASE,
  airportCrumbs,
  librarySections,
  resolveActiveSection,
} from "~/features/airport/components/Management/airportSections";
import type { AirportWeather } from "~/features/airport/hooks/useAirportWeather";
import { useAtisChoice } from "~/features/airport/hooks/useAtisChoice";
import { resolveWeatherSource } from "~/features/airport/model/calculation/airport.calculation";
import { closedRunwayIds } from "~/features/airport/model/calculation/closedRunways.calculation";
import { atisLetter } from "~/features/airport/model/mapper/atis.mapper";
import { metarWind } from "~/features/airport/model/mapper/wind.mapper";
import type { Wind } from "~/features/airport/model/wind.model";
import { AirportService } from "~/features/airport/service";
import { useAirportMap } from "~/features/airport-map/hooks/useAirportMap";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import { flightRunwaysAt, flightStandsAt } from "~/features/flight/model/calculation/pinnedAirports.calculation";
import { GateService } from "~/features/gate/service";
import type { Notam } from "~/features/notam";
import { ParkingPositionService } from "~/features/parking-position/service";
import { RunwayService } from "~/features/runway/service";
import { TerminalService } from "~/features/terminal/service";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { padZero } from "~/shared/lib/time";
import { FilterInput } from "~/shared/ui/Filter/FilterInput";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const [airport, runways, terminals, parkingPositions, gates, notams, weather] = await Promise.all([
    new AirportService().fetchById(params.id),
    new RunwayService().fetchAll(params.id),
    new TerminalService().fetchAll(params.id),
    new ParkingPositionService().fetchAll(params.id),
    new GateService().fetchAll(params.id),
    new AirportService().fetchNotams(params.id).catch((): Notam[] | null => null),
    new AirportService().fetchWeather(params.id).catch((): AirportWeatherReport[] | null => null),
  ]);
  return { data: { airport, runways, terminals, parkingPositions, gates, notams }, weather };
}

function windWords(wind: Wind): string {
  return wind.direction === null ? `variable ${wind.speed} kt` : `${padZero(wind.direction, 3)}° ${wind.speed} kt`;
}

type RunwaySourcesProps = {
  wind: Wind | null;
  letter: string | null;
  hasAtis: boolean;
};

function RunwaySources({ wind, letter, hasAtis }: RunwaySourcesProps) {
  const windPart =
    wind === null ? "No wind reported, so no wind components." : `Wind components from the METAR, ${windWords(wind)}.`;
  const atisPart = hasAtis ? ` Arrivals and departures from ATIS${letter === null ? "" : ` ${letter}`}.` : "";

  return (
    <p className="text-xs text-gray-500 dark:text-gray-400">
      {windPart}
      {atisPart}
    </p>
  );
}

export default function AirportPreviewLayout() {
  const { data, weather: reports } = useLoaderData<typeof clientLoader>();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { currentFlight } = useCurrentFlight();
  usePageTitle(`${data.airport.iataCode} | Airports library`);

  const groundMap = useAirportMap(data.airport.id, data);

  const section = resolveActiveSection(pathname);
  const [draft, setDraft] = useState({ section: section.key, filter: "" });
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const filter = draft.section === section.key ? draft.filter : "";
  const setFilter = (value: string) => setDraft({ section: section.key, filter: value });
  const clearFilter = useCallback(() => setDraft((previous) => ({ ...previous, filter: "" })), []);

  const weather: AirportWeather = reports === null ? { status: "failed" } : { status: "ready", reports };
  const atis = useAtisChoice(weather, null);
  const stands = flightStandsAt(currentFlight, data.airport.id);
  const flightRunways = flightRunwaysAt(currentFlight, data.airport.id);
  const wind = metarWind(reports ?? [], resolveWeatherSource(user?.defaultWeatherSource));
  const runwaysInUse = {
    arrival: atis.reports.flatMap((report) => report.arrivalRunways),
    departure: atis.reports.flatMap((report) => report.departureRunways),
  };
  const closedRunways = closedRunwayIds(
    atis.reports.map(({ content }) => content),
    data.runways,
  );
  const firstAtis = atis.reports[0] ?? null;

  const visible = useMemo(() => filterAirportSection(section, data, filter), [section, data, filter]);
  const context: AirportPreviewContext = {
    ...visible,
    isFiltered: filter !== "",
    clearFilter,
    wind,
    runwaysInUse,
    atisLetter: firstAtis === null ? null : atisLetter(firstAtis.content),
  };

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={airportCrumbs({ path: AIRPORT_LIBRARY_BASE, label: "Airports library" }, data.airport, section)}
      />

      <section
        aria-label="Weather and ATIS"
        className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
      >
        <LibraryAirportHeader airport={data.airport} />
        <div className="@container/brief">
          <div className="grid grid-cols-1 gap-8 px-6 py-5 @4xl/brief:grid-cols-2">
            <AirportWeatherNow weather={weather} />
            <div className="flex min-w-0 flex-col gap-6">
              <AirportAtisNow weather={weather} runways={data.runways} ownRunway={null} />
              <AirportNotamsBrief icaoCode={data.airport.icaoCode} notams={{ status: "ready", notams: data.notams }} />
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <section
          aria-label="Airport layout"
          className={twMerge(
            "min-w-0 space-y-3 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900",
            isMapExpanded && "hidden",
          )}
        >
          <div className="flex flex-col gap-3">
            <AirportSectionTabs
              basePath={AIRPORT_LIBRARY_BASE}
              airportId={data.airport.id}
              activeSection={section}
              sections={librarySections}
            />
            {sectionItemCount(section, data) > 0 && (
              <div className="w-full">
                <FilterInput value={filter} onChange={setFilter} placeholder={section.filterPlaceholder} />
              </div>
            )}
          </div>
          {section.key === "runways" && data.runways.length > 0 && (
            <RunwaySources
              wind={wind}
              letter={firstAtis === null ? null : atisLetter(firstAtis.content)}
              hasAtis={firstAtis !== null}
            />
          )}
          <Outlet context={context} />
        </section>

        <section
          aria-label="Airport map"
          className={twMerge(
            "h-[40rem] overflow-hidden rounded-2xl border border-gray-200 lg:sticky lg:top-0 dark:border-gray-800",
            isMapExpanded && "lg:col-span-2",
          )}
        >
          <AirportBriefingMap
            airport={data.airport}
            runways={data.runways}
            terminals={data.terminals}
            parkingPositions={data.parkingPositions}
            gates={data.gates}
            groundMap={groundMap}
            runwaysInUse={runwaysInUse}
            hasAtis={atis.reports.length > 0}
            closedRunwayIds={closedRunways}
            wind={wind}
            standNote={null}
            assignedStand={stands[0] ?? null}
            flightRunways={flightRunways}
            isExpanded={isMapExpanded}
            onToggleExpand={() => setIsMapExpanded((value) => !value)}
            renderStandActions={
              currentFlight === null || stands.length === 0
                ? undefined
                : (parkingPosition) => (
                    <StandAssignActions flight={currentFlight} stands={stands} parkingPosition={parkingPosition} />
                  )
            }
            renderRunwayActions={
              currentFlight === null || flightRunways.length === 0
                ? undefined
                : (runway) => <RunwayAssignActions flight={currentFlight} runways={flightRunways} runway={runway} />
            }
          />
        </section>
      </div>
    </div>
  );
}
