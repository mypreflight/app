import { Alert, Button } from "flowbite-react";
import React from "react";
import { HiExclamationCircle } from "react-icons/hi";
import { LuRefreshCw } from "react-icons/lu";
import { OsmReadProgress } from "~/features/airport/components/Enrichment/OsmReadProgress";
import type { OsmPullRun } from "~/features/airport/model/airport.model";
import { dateToZuluStamp } from "~/shared/ui/Date/zuluStamp";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

type Props = {
  pulledAt: string;
  run: OsmPullRun | null;
  isStarting: boolean;
  error: string | null;
  onRead: () => void;
};

export function GroundReadStatus({ pulledAt, run, isStarting, error, onRead }: Props) {
  return (
    <div className="flex flex-col gap-3">
      {run === null ? (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <FigureLabel>Read from OpenStreetMap</FigureLabel>
            <p className="font-mono text-sm text-gray-900 dark:text-gray-100">{dateToZuluStamp(new Date(pulledAt))}</p>
          </div>
          <Button color="light" size="xs" className="shrink-0 space-x-1.5" onClick={onRead} disabled={isStarting}>
            <LuRefreshCw aria-hidden={true} />
            <span>Read again</span>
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
