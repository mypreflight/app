import { Button } from "flowbite-react";
import React, { useCallback, useEffect, useState } from "react";
import type { Airframe } from "~/features/airframe/model/airframe.model";
import { CatalogueRefreshResult } from "~/features/cabin-layout/components/Catalogue/CatalogueRefreshResult";
import { CabinLayoutTable } from "~/features/cabin-layout/components/Table/CabinLayoutTable";
import type { CabinLayout, CabinLayoutSyncResult } from "~/features/cabin-layout/model/cabinLayout.model";
import type { Operator } from "~/features/operator/model/operator.model";
import { useApi } from "~/shared/api/useApi";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";
import { LoadingData } from "~/shared/ui/Table/LoadingStates/LoadingData";

type RefreshState =
  | { status: "idle" }
  | { status: "running" }
  | { status: "done"; result: CabinLayoutSyncResult }
  | { status: "failed" };

export default function CabinLayoutsListRoute() {
  usePageTitle("Cabin layout catalogue");

  const { airframeService, cabinLayoutService, operatorService } = useApi();
  const [layouts, setLayouts] = useState<CabinLayout[] | null>(null);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [airframes, setAirframes] = useState<Airframe[]>([]);
  const [hasFailed, setHasFailed] = useState(false);
  const [refresh, setRefresh] = useState<RefreshState>({ status: "idle" });

  const load = useCallback(async () => {
    setHasFailed(false);
    try {
      setLayouts(await cabinLayoutService.fetchCatalogue());
    } catch (error) {
      console.error("Failed to load the cabin layouts", error);
      setHasFailed(true);
    }
  }, [cabinLayoutService]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const report = (error: unknown) => console.error("Failed to load the names for the cabin layouts", error);
    operatorService.fetchAll().then(setOperators).catch(report);
    airframeService.fetchAll().then(setAirframes).catch(report);
  }, [operatorService, airframeService]);

  const refreshCatalogue = async () => {
    setRefresh({ status: "running" });
    try {
      setRefresh({ status: "done", result: await cabinLayoutService.sync() });
    } catch (error) {
      console.error("Failed to refresh the cabin layouts", error);
      setRefresh({ status: "failed" });
      return;
    }
    await load();
  };

  return (
    <>
      <PageHeader
        title="Cabin layouts"
        actions={
          <Button size="xs" color="indigo" disabled={refresh.status === "running"} onClick={refreshCatalogue}>
            {refresh.status === "running" ? "Refreshing…" : "Refresh catalogue"}
          </Button>
        }
      />

      <p className="mb-4 max-w-prose text-sm text-gray-500 dark:text-gray-400">
        Seat maps for every airline and aircraft type LOPA publishes. Each layout records the sources it was read from
        and the day it was first seen; a layout LOPA stops publishing is marked withdrawn rather than removed.
      </p>

      {refresh.status !== "idle" && refresh.status !== "running" && (
        <div className="mb-5">
          <CatalogueRefreshResult result={refresh.status === "done" ? refresh.result : null} />
        </div>
      )}

      {hasFailed && <LoadFailedState title="Cabin layouts could not be retrieved." onRetry={load} />}
      {!hasFailed && layouts === null && <LoadingData />}
      {!hasFailed && layouts !== null && (
        <CabinLayoutTable layouts={layouts} operators={operators} airframes={airframes} />
      )}
    </>
  );
}
