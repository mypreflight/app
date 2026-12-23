import { Alert } from "flowbite-react";
import React from "react";
import { HiExclamationCircle } from "react-icons/hi";
import { OsmReadProgress } from "~/features/airport/components/Enrichment/OsmReadProgress";
import type { OsmPullRun } from "~/features/airport/model/airport.model";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";

const COMPARED_RECORDS = ["Boundary", "Location", "Runways", "Terminals", "Parking stands", "Gates", "Ground detail"];

type Props = {
  icaoCode: string;
  run: OsmPullRun | null;
  error: string | null;
};

function readingHint(attempt: number): string {
  const carriesOn = "You can close this window: the read carries on, and the review waits here when you come back.";

  return attempt > 1
    ? `OpenStreetMap couldn't be reached, so it's being read again. ${carriesOn}`
    : `Overpass answers in its own time, from seconds to a few minutes. ${carriesOn}`;
}

export function OsmPullPrompt({ icaoCode, run, error }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-gray-700 dark:text-gray-300">
        OpenStreetMap is read for the aerodrome filed under{" "}
        <span className="font-mono font-bold text-gray-900 dark:text-white">{icaoCode}</span> and compared, record by
        record, against what this airport holds today.
      </p>

      <div className="rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3 dark:border-gray-800 dark:bg-gray-900/40">
        {run === null ? (
          <>
            <FieldLabel>Compared</FieldLabel>
            <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-700 dark:text-gray-300">
              {COMPARED_RECORDS.map((record) => (
                <li key={record}>{record}</li>
              ))}
            </ul>
          </>
        ) : (
          <OsmReadProgress startedAt={run.startedAt} hint={readingHint(run.attempt)} />
        )}
      </div>

      <p className="text-sm text-gray-500 dark:text-gray-400">
        The read writes nothing and can take a few minutes, because Overpass is a free public service. Every difference
        it finds comes back for review, and only the ones selected are applied.
      </p>

      {error !== null && (
        <Alert color="failure" icon={HiExclamationCircle}>
          {error}
        </Alert>
      )}
    </div>
  );
}
