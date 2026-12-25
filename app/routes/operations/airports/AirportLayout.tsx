import type { Route } from ".react-router/types/app/routes/operations/airports/+types/AirportLayout";
import React, { useMemo, useState } from "react";
import { Outlet, useLoaderData, useLocation, useNavigate, useSearchParams } from "react-router";
import { EnrichAirportDataModal } from "~/features/airport/components/Enrichment/EnrichAirportDataModal";
import { UpdateAirportModal } from "~/features/airport/components/Forms/UpdateAirportModal";
import { AirportHeadline } from "~/features/airport/components/Header/AirportHeadline";
import { AirportOsmImportNotice } from "~/features/airport/components/Import/AirportOsmImportNotice";
import { AirportSectionTabs } from "~/features/airport/components/Management/AirportSectionTabs";
import { AirportSectionToolbar } from "~/features/airport/components/Management/AirportSectionToolbar";
import {
  type AirportManagementContext,
  sectionItemCount,
} from "~/features/airport/components/Management/airportManagementContext";
import { filterAirportSection } from "~/features/airport/components/Management/airportSectionFilters";
import {
  AIRPORT_MANAGEMENT_BASE,
  airportCrumbs,
  airportEnrichPath,
  isAirportEditRequested,
  isAirportEnrichRequested,
  resolveActiveSection,
  sectionMapTitle,
} from "~/features/airport/components/Management/airportSections";
import { AirportLocationMap } from "~/features/airport/components/Overview/AirportLocationMap";
import { useOsmImportWatch } from "~/features/airport/hooks/useOsmImportWatch";
import { AirportService } from "~/features/airport/service";
import { GateService } from "~/features/gate/service";
import type { Notam } from "~/features/notam";
import { NotamsImportedAt } from "~/features/notam/components/NotamsImportedAt";
import { STAND_FILTERS } from "~/features/parking-position/model/calculation/standTable.calculation";
import { ParkingPositionService } from "~/features/parking-position/service";
import { RunwayService } from "~/features/runway/service";
import { TerminalService } from "~/features/terminal/service";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { paramsOf, revalidatesBeyond } from "~/shared/lib/tableFilters";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const [airport, runways, terminals, parkingPositions, gates, notams] = await Promise.all([
    new AirportService().fetchById(params.id),
    new RunwayService().fetchAll(params.id),
    new TerminalService().fetchAll(params.id),
    new ParkingPositionService().fetchAll(params.id),
    new GateService().fetchAll(params.id),
    new AirportService().fetchNotams(params.id).catch((): Notam[] | null => null),
  ]);
  return { airport, runways, terminals, parkingPositions, gates, notams };
}

export const shouldRevalidate = revalidatesBeyond(paramsOf(STAND_FILTERS));

export default function AirportLayout() {
  const data = useLoaderData<typeof clientLoader>();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  usePageTitle(`${data.airport.iataCode} | Airport`);
  useOsmImportWatch(data.airport);

  const section = resolveActiveSection(pathname);
  const [draft, setDraft] = useState({ section: section.key, filter: "" });
  const filter = draft.section === section.key ? draft.filter : "";
  const [importsApplied, setImportsApplied] = useState(0);
  const setFilter = (value: string) => setDraft({ section: section.key, filter: value });

  const visible = useMemo(() => filterAirportSection(section, data, filter), [section, data, filter]);
  const context: AirportManagementContext = {
    ...visible,
    isFiltered: filter !== "",
    clearFilter: () => setFilter(""),
    importsApplied,
  };

  return (
    <div className="space-y-6">
      <div>
        <PageHeader
          crumbs={airportCrumbs({ path: AIRPORT_MANAGEMENT_BASE, label: "Airports" }, data.airport, section)}
        />
        <AirportHeadline airport={data.airport} lastDataUpdate={data.airport.lastDataUpdate} />
        <div className="mt-4 empty:hidden">
          <AirportOsmImportNotice airport={data.airport} enrichPath={airportEnrichPath(pathname)} />
        </div>
      </div>

      <div className={section.isFullWidth ? "grid grid-cols-1" : "grid grid-cols-1 gap-4 lg:grid-cols-2"}>
        <div className="min-w-0 space-y-4">
          <AirportSectionTabs
            basePath={AIRPORT_MANAGEMENT_BASE}
            airportId={data.airport.id}
            activeSection={section}
            counts={{ notams: data.notams?.length }}
          />
          {!section.hasOwnToolbar && sectionItemCount(section, data) > 0 && (
            <AirportSectionToolbar
              airportId={data.airport.id}
              section={section}
              filter={filter}
              onFilterChange={setFilter}
              meta={section.key === "notams" ? <NotamsImportedAt notams={data.notams} /> : undefined}
            />
          )}
          <Outlet context={context} />
        </div>

        {!section.isFullWidth && (
          <div className="h-80 lg:sticky lg:top-0 lg:h-[36rem]">
            <AirportLocationMap
              airport={visible.airport}
              runways={visible.runways}
              terminals={visible.terminals}
              parkingPositions={visible.parkingPositions}
              gates={visible.gates}
              visibleLayers={section.layers}
              title={sectionMapTitle(section)}
            />
          </div>
        )}
      </div>

      {isAirportEditRequested(searchParams) && (
        <UpdateAirportModal airport={data.airport} close={() => navigate(pathname)} />
      )}

      {isAirportEnrichRequested(searchParams) && (
        <EnrichAirportDataModal
          airport={data.airport}
          close={() => navigate(pathname)}
          onApplied={() => setImportsApplied((count) => count + 1)}
        />
      )}
    </div>
  );
}
