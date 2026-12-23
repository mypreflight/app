import { Alert, Button } from "flowbite-react";
import React from "react";
import { HiCloudDownload, HiExclamationCircle } from "react-icons/hi";
import { Link, useLocation } from "react-router";
import { OsmReadProgress } from "~/features/airport/components/Enrichment/OsmReadProgress";
import { airportEnrichPath } from "~/features/airport/components/Management/airportSections";
import type { OsmPullRun } from "~/features/airport/model/airport.model";
import { dateToZuluStamp } from "~/shared/ui/Date/zuluStamp";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

type Props = {
  pulledAt: string;
  run: OsmPullRun | null;
  error: string | null;
};

export function GroundReadStatus({ pulledAt, run, error }: Props) {
  const { pathname } = useLocation();

  return (
    <div className="flex flex-col gap-3">
      {run === null ? (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <FigureLabel>Read from OpenStreetMap</FigureLabel>
            <p className="font-mono text-sm text-gray-900 dark:text-gray-100">{dateToZuluStamp(new Date(pulledAt))}</p>
          </div>
          <Button as={Link} to={airportEnrichPath(pathname)} color="light" size="xs" className="shrink-0 space-x-1.5">
            <HiCloudDownload aria-hidden={true} />
            <span>Enrich data</span>
          </Button>
        </div>
      ) : (
        <OsmReadProgress startedAt={run.startedAt} hint="What was moved by hand stays where it was put." />
      )}
      {error !== null && (
        <Alert color="failure" icon={HiExclamationCircle}>
          {error}
        </Alert>
      )}
    </div>
  );
}
