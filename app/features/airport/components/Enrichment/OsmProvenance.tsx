import { Button } from "flowbite-react";
import React from "react";
import { HiRefresh } from "react-icons/hi";
import { OsmReadProgress } from "~/features/airport/components/Enrichment/OsmReadProgress";
import type { AirportOsmProposal, OsmPullRun } from "~/features/airport/model/airport.model";
import { LastLoadedAt } from "~/shared/ui/Date/LastLoadedAt";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

type Props = {
  proposal: AirportOsmProposal;
  refresh: OsmPullRun | null;
  onRefresh: () => void;
};

function refreshHint(attempt: number): string {
  return attempt > 1
    ? "OpenStreetMap couldn't be reached, so it's being read again. The review below stays until it answers."
    : "The review below is replaced as soon as OpenStreetMap answers, which can take a few minutes.";
}

export function OsmProvenance({ proposal, refresh, onRefresh }: Props) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3 dark:border-gray-800 dark:bg-gray-900/40">
      <div className="min-w-0 flex-1">
        <FigureLabel>Source</FigureLabel>
        <p className="mt-0.5 text-sm font-medium text-gray-900 dark:text-white">
          {proposal.source}
          {proposal.providerName !== null && (
            <span className="font-normal text-gray-500 dark:text-gray-400"> · listed as {proposal.providerName}</span>
          )}
        </p>

        {refresh === null ? (
          <p className="mt-1">
            <LastLoadedAt at={proposal.pulledAt} label="Read" />
          </p>
        ) : (
          <div className="mt-2">
            <OsmReadProgress startedAt={refresh.startedAt} hint={refreshHint(refresh.attempt)} />
          </div>
        )}
      </div>

      {refresh === null && (
        <Button color="light" size="xs" onClick={onRefresh} className="shrink-0 px-3">
          <span className="flex items-center gap-1.5">
            <HiRefresh className="size-3.5 shrink-0" aria-hidden={true} />
            <span>Pull fresh data</span>
          </span>
        </Button>
      )}
    </div>
  );
}
