import type { Route } from ".react-router/types/app/routes/pilot/airports/+types/AirportPreviewLayout";
import React, { useCallback, useMemo, useState } from "react";
import { Outlet, useLoaderData, useLocation, useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import type { AirportWeatherReport } from "~/features/airport";
import { AirportBriefingMap } from "~/features/airport/components/Briefing/AirportBriefingMap";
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
import { useAirportClosures } from "~/features/airport/hooks/useAirportClosures";
import { useAtisChoice } from "~/features/airport/hooks/useAtisChoice";
import { useOpenedAirportWeather } from "~/features/airport/hooks/useOpenedAirportWeather";
import { resolveWeatherSource } from "~/features/airport/model/calculation/airport.calculation";
import { type ClosureSource, ClosureSourceKind } from "~/features/airport/model/closure.model";
import { atisLetter } from "~/features/airport/model/mapper/atis.mapper";
import { toReportedClosures } from "~/features/airport/model/mapper/reportedClosures.mapper";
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
import { useMediaQuery } from "~/shared/hooks/useMediaQuery";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { padZero } from "~/shared/lib/time";
import { FilterInput } from "~/shared/ui/Filter/FilterInput";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

const OVERLAY_QUERY = "(min-width: 1180px)";
const PANEL_WIDTH = 536;
const PANEL_GAP = 16;
const PANEL_COVERS = PANEL_WIDTH + PANEL_GAP;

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
  const { data, weather: stored } = useLoaderData<typeof clientLoader>();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentFlight } = useCurrentFlight();
  usePageTitle(`${data.airport.iataCode} | Airports library`);

  const groundMap = useAirportMap(data.airport.id, data);

  const section = resolveActiveSection(pathname, librarySections);
  const [draft, setDraft] = useState({ section: section.key, filter: "" });
  const isOverlaid = useMediaQuery(OVERLAY_QUERY);
  const filter = draft.section === section.key ? draft.filter : "";
  const setFilter = (value: string) => setDraft({ section: section.key, filter: value });
  const clearFilter = useCallback(() => setDraft((previous) => ({ ...previous, filter: "" })), []);

  const weather = useOpenedAirportWeather(data.airport.id, stored);
  const atis = useAtisChoice(weather, null);
  const notamClosures = useAirportClosures(data.airport.id);
  const stands = flightStandsAt(currentFlight, data.airport.id);
  const flightRunways = flightRunwaysAt(currentFlight, data.airport.id);
  const wind = metarWind(
    weather.status === "ready" ? weather.reports : [],
    resolveWeatherSource(user?.defaultWeatherSource),
  );
  const runwaysInUse = {
    arrival: atis.current.flatMap((report) => report.arrivalRunways),
    departure: atis.current.flatMap((report) => report.departureRunways),
  };
  const closures = toReportedClosures(atis.current, notamClosures);
  const openSource = ({ kind, id }: ClosureSource) => {
    clearFilter();
    const tab = kind === ClosureSourceKind.Notam ? "notams" : "atis";
    navigate(`${AIRPORT_LIBRARY_BASE}/${data.airport.id}/${tab}#${encodeURIComponent(id)}`, {
      preventScrollReset: true,
    });
  };
  const firstAtis = atis.current[0] ?? null;

  const visible = useMemo(() => filterAirportSection(section, data, filter), [section, data, filter]);
  const context: AirportPreviewContext = {
    ...visible,
    airport: data.airport,
    weather,
    atis,
    notamClosures,
    isFiltered: filter !== "",
    clearFilter,
    wind,
    runwaysInUse,
    atisLetter: firstAtis === null ? null : atisLetter(firstAtis.content),
  };

  return (
    <>
      <PageHeader
        crumbs={airportCrumbs({ path: AIRPORT_LIBRARY_BASE, label: "Airports library" }, data.airport, section)}
      />

      <div
        data-full-bleed={isOverlaid || undefined}
        className={isOverlaid ? "absolute inset-0 isolate overflow-hidden" : "space-y-3"}
      >
        <section
          aria-label="Airport map"
          className={
            isOverlaid
              ? "absolute inset-0"
              : "h-[45dvh] min-h-72 overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800"
          }
        >
          <AirportBriefingMap
            key={String(isOverlaid)}
            airport={data.airport}
            runways={data.runways}
            terminals={data.terminals}
            groundMap={groundMap}
            runwaysInUse={runwaysInUse}
            hasAtis={atis.current.length > 0}
            closures={closures}
            wind={wind}
            standNote={null}
            assignedStand={stands[0] ?? null}
            flightRunways={flightRunways}
            coveredStart={isOverlaid ? PANEL_COVERS : 0}
            onOpenSource={openSource}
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

        <section
          aria-label={`${data.airport.name} briefing`}
          style={isOverlaid ? { width: PANEL_WIDTH } : undefined}
          className={twMerge(
            "flex min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900",
            isOverlaid && "absolute inset-y-4 start-4 z-10 shadow-lg",
          )}
        >
          <LibraryAirportHeader airport={data.airport} />
          <div className="shrink-0 px-3">
            <AirportSectionTabs
              basePath={AIRPORT_LIBRARY_BASE}
              airportId={data.airport.id}
              activeSection={section}
              sections={librarySections}
              label="Airport information"
              isCompact={true}
            />
          </div>
          {sectionItemCount(section, data) > 0 && (
            <div className="shrink-0 px-5 pt-4">
              <FilterInput value={filter} onChange={setFilter} placeholder={section.filterPlaceholder} />
            </div>
          )}
          <div key={section.key} className="@container/brief min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
            {section.key === "runways" && data.runways.length > 0 && (
              <RunwaySources
                wind={wind}
                letter={firstAtis === null ? null : atisLetter(firstAtis.content)}
                hasAtis={firstAtis !== null}
              />
            )}
            <Outlet context={context} />
          </div>
        </section>
      </div>
    </>
  );
}
