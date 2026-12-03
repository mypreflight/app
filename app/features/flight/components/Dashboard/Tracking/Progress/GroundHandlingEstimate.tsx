import React from "react";
import {
  GROUND_HANDLING_CLOCK_TICK_MS,
  groundHandlingTitle,
  type PerformingProgress,
  performingProgress,
  runningGroundHandling,
} from "~/features/flight/lib/groundHandling";
import type { FlightServiceType, FlightStatus, GroundHandlings } from "~/features/flight/model";
import { useNow } from "~/shared/hooks/useNow";
import { durationMinutes, formatCompactDuration } from "~/shared/lib/time";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

type Props = {
  groundHandling: GroundHandlings;
  status: FlightStatus;
  serviceType: FlightServiceType;
};

function Outlook({ progress, now }: { progress: PerformingProgress; now: Date }) {
  switch (progress.kind) {
    case "estimate":
      return (
        <>
          ends about{" "}
          <span className="tabular-nums text-gray-700 dark:text-gray-200">
            <FormattedIcaoTime date={progress.at} />
          </span>
          , in {formatCompactDuration(durationMinutes(now, progress.at))}, per GSX
        </>
      );
    case "finishingUp":
      return "is finishing up in GSX";
    case "estimating":
      return "is under way in GSX, estimating the end";
  }
}

export function GroundHandlingEstimate({ groundHandling, status, serviceType }: Props) {
  const now = useNow(GROUND_HANDLING_CLOCK_TICK_MS);
  const handling = runningGroundHandling(groundHandling, status, now);

  if (handling === null) {
    return null;
  }

  return (
    <p className="mt-2 w-0 min-w-full text-xs text-gray-500 dark:text-gray-400">
      <span className="font-bold text-gray-700 dark:text-gray-200">
        {groundHandlingTitle(handling.service, serviceType)}
      </span>{" "}
      <Outlook progress={performingProgress(handling, serviceType)} now={now} />
    </p>
  );
}
