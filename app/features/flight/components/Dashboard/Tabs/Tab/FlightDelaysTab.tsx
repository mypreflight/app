import { Button } from "flowbite-react";
import React, { useState } from "react";
import { FaPlus } from "react-icons/fa6";
import type { DelayReport } from "~/features/delay";
import { DelaySummary } from "~/features/delay/components/DelaySummary";
import { FileDelayReportModal } from "~/features/delay/components/FileDelayReportModal";
import { RemoveDelayReportConfirmModal } from "~/features/delay/components/RemoveDelayReportConfirmModal";
import { canFileDelayReport } from "~/features/delay/model/policy/delay.policy";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { isBeforeOffBlock } from "~/features/flight/model/calculation/flightPhase.calculation";
import { CardHeader } from "~/shared/ui/Layout/CardHeader";
import { CardToolbar } from "~/shared/ui/Layout/CardToolbar";
import { Container } from "~/shared/ui/Layout/Container";

export function FlightDelaysTab() {
  const { flight, delayRequest } = useTrackedFlight();
  const [filing, setFiling] = useState(false);
  const [reportToRemove, setReportToRemove] = useState<DelayReport | null>(null);

  const canFile = canFileDelayReport(delayRequest);
  const hasDeparted = flight ? !isBeforeOffBlock(flight.status) : false;

  return (
    <div className="mt-4 flex flex-col gap-4">
      <Container padding="condensed" header={<CardHeader title="Delay allocation" />}>
        {delayRequest && (
          <CardToolbar>
            <Button color="blue" onClick={() => setFiling(true)} disabled={!canFile}>
              <FaPlus className="me-1.5" />
              File delay report
            </Button>
          </CardToolbar>
        )}

        {delayRequest ? (
          <DelaySummary delayRequest={delayRequest} onRemove={setReportToRemove} />
        ) : hasDeparted ? (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-300">
            Flight departed on time, safe travels! ✈️
          </div>
        ) : (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Nothing to report yet. Delays over 3 minutes appear here once the flight is off-block.
          </p>
        )}
      </Container>

      {filing && delayRequest && (
        <FileDelayReportModal maxMinutes={delayRequest.unallocatedMinutes} close={() => setFiling(false)} />
      )}
      {reportToRemove && (
        <RemoveDelayReportConfirmModal report={reportToRemove} close={() => setReportToRemove(null)} />
      )}
    </div>
  );
}
