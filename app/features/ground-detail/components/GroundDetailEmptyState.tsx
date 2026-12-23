import { Alert, Button } from "flowbite-react";
import React from "react";
import { FaCircleInfo } from "react-icons/fa6";
import { HiCloudDownload, HiExclamationCircle } from "react-icons/hi";
import { Link, useLocation } from "react-router";
import { OsmReadProgress } from "~/features/airport/components/Enrichment/OsmReadProgress";
import { airportEnrichPath } from "~/features/airport/components/Management/airportSections";
import type { OsmPullRun } from "~/features/airport/model/airport.model";
import { EmptyStateIcon } from "~/shared/ui/Table/LoadingStates/EmptyStateIcon";
import { EmptyStateText } from "~/shared/ui/Table/LoadingStates/EmptyStateText";
import { TableEmptyState } from "~/shared/ui/Table/LoadingStates/TableEmptyState";

type Props = {
  run: OsmPullRun | null;
  error: string | null;
};

export function GroundDetailEmptyState({ run, error }: Props) {
  const { pathname } = useLocation();

  if (run !== null) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white px-4 py-4 dark:border-gray-800 dark:bg-gray-900">
        <OsmReadProgress
          startedAt={run.startedAt}
          hint="It can take a few minutes. You can leave this page: the read carries on without it."
        />
      </div>
    );
  }

  return (
    <TableEmptyState>
      <EmptyStateIcon icon={FaCircleInfo} color="blue" />
      <EmptyStateText
        title="No ground detail yet"
        paragraph="Taxiways, holding points, stand lines, aprons and buildings are imported from OpenStreetMap with the rest of the airport. Once they are here, each can be moved by hand."
      />
      {error !== null && (
        <Alert color="failure" icon={HiExclamationCircle} className="text-left">
          {error}
        </Alert>
      )}
      <Button as={Link} to={airportEnrichPath(pathname)} className="mx-auto w-fit space-x-1.5" color="indigo">
        <HiCloudDownload />
        <span>Enrich data</span>
      </Button>
    </TableEmptyState>
  );
}
