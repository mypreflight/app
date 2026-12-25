import React, { useCallback, useEffect, useState } from "react";
import type { Airframe } from "~/features/airframe/model/airframe.model";
import { HoldTable } from "~/features/cargo-hold/components/Table/HoldTable";
import type { AircraftHoldLayout } from "~/features/cargo-hold/model/cargoHold.model";
import { useApi } from "~/shared/api/useApi";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";
import { LoadingData } from "~/shared/ui/Table/LoadingStates/LoadingData";

export default function CargoHoldsListRoute() {
  usePageTitle("Cargo hold catalogue");

  const { airframeService, cargoHoldService } = useApi();
  const [layouts, setLayouts] = useState<AircraftHoldLayout[] | null>(null);
  const [airframes, setAirframes] = useState<Airframe[]>([]);
  const [hasFailed, setHasFailed] = useState(false);

  const load = useCallback(async () => {
    setHasFailed(false);
    try {
      setLayouts(await cargoHoldService.fetchCatalogue());
    } catch (error) {
      console.error("Failed to load the cargo holds", error);
      setHasFailed(true);
    }
  }, [cargoHoldService]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    airframeService
      .fetchAll()
      .then(setAirframes)
      .catch((error: unknown) => console.error("Failed to load the names for the cargo holds", error));
  }, [airframeService]);

  return (
    <>
      <PageHeader title="Cargo hold catalogue" />

      <p className="mb-4 max-w-prose text-sm text-gray-500 dark:text-gray-400">
        Hold configurations for every curated airframe type. Volumes and device counts follow published airframe
        figures; compartment limits are derived from the positions each compartment holds.
      </p>

      {hasFailed && <LoadFailedState title="The hold catalogue could not be retrieved." onRetry={load} />}
      {!hasFailed && layouts === null && <LoadingData />}
      {!hasFailed && layouts !== null && <HoldTable layouts={layouts} airframes={airframes} />}
    </>
  );
}
