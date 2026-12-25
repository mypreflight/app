import { Button } from "flowbite-react";
import React, { useCallback, useEffect, useState } from "react";
import { HiPlus } from "react-icons/hi";
import { Link, Outlet, useSearchParams } from "react-router";
import { useDataRefresh } from "~/app-state/useDataRefresh";
import type { ListedAirport } from "~/features/airport";
import { EnrichAirportDataModal } from "~/features/airport/components/Enrichment/EnrichAirportDataModal";
import type { AirportListContext } from "~/features/airport/components/List/airportListContext";
import { AirportTable } from "~/features/airport/components/Table/AirportTable";
import { opensOnBacklog } from "~/features/airport/model/calculation/airportTable.calculation";
import { useApi } from "~/shared/api/useApi";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";
import { LoadingData } from "~/shared/ui/Table/LoadingStates/LoadingData";

const ENRICH_PARAM = "enrich";

export default function AirportsListRoute() {
  usePageTitle("Airport list");

  const { airportService } = useApi();
  const { markRefreshed } = useDataRefresh();
  const [airports, setAirports] = useState<ListedAirport[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasFailed, setHasFailed] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const reload = useCallback(async () => {
    setIsLoading(true);
    setHasFailed(false);
    try {
      setAirports(await airportService.fetchAll());
      markRefreshed();
    } catch (error) {
      console.error("Failed to load airports", error);
      setHasFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, [airportService, markRefreshed]);

  useEffect(() => {
    reload();
  }, [reload]);

  const isUngraded = !searchParams.has("quality");

  useEffect(() => {
    if (isUngraded) setSearchParams(opensOnBacklog, { replace: true });
  }, [isUngraded, setSearchParams]);

  const openEnrichment = (airport: ListedAirport) => {
    const next = new URLSearchParams(searchParams);
    next.set(ENRICH_PARAM, airport.id);
    setSearchParams(next);
  };

  const closeEnrichment = () => {
    const next = new URLSearchParams(searchParams);
    next.delete(ENRICH_PARAM);
    setSearchParams(next, { replace: true });
  };

  const enriching = airports?.find(({ id }) => id === searchParams.get(ENRICH_PARAM)) ?? null;
  const context: AirportListContext = { reload, listPath: `/airports?${searchParams.toString()}` };

  return (
    <>
      <PageHeader
        title="Airports"
        actions={
          <Button
            as={Link}
            to={`/airports/new?${searchParams.toString()}`}
            size="xs"
            color="indigo"
            className="space-x-1.5"
          >
            <HiPlus aria-hidden={true} />
            <span>Create new</span>
          </Button>
        }
      />

      {(airports === null || isUngraded) && !hasFailed && <LoadingData />}
      {hasFailed && <LoadFailedState title="Airports could not be retrieved." onRetry={reload} />}
      {airports !== null && !isUngraded && !hasFailed && (
        <AirportTable airports={airports} isLoading={isLoading} onEnrich={openEnrichment} />
      )}

      {enriching !== null && <EnrichAirportDataModal airport={enriching} close={closeEnrichment} onApplied={reload} />}

      <Outlet context={context} />
    </>
  );
}
