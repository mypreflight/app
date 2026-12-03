import React from "react";
import {
  groundHandlingProgress,
  groundHandlingTitle,
  runningGroundHandling,
} from "~/features/flight/lib/groundHandling";
import type { FlightServiceType, FlightStatus, GroundHandlings } from "~/features/flight/model";
import { useNow } from "~/shared/hooks/useNow";
import { durationMinutes, formatCompactDuration } from "~/shared/lib/time";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

const CLOCK_TICK_MS = 15_000;

type Props = {
  groundHandling: GroundHandlings;
  status: FlightStatus;
  serviceType: FlightServiceType;
};

export function GroundHandlingEstimate({ groundHandling, status, serviceType }: Props) {
  const now = useNow(CLOCK_TICK_MS);
  const handling = runningGroundHandling(groundHandling, status, now);

  if (handling === null) {
    return null;
  }

  const title = groundHandlingTitle(handling.service, serviceType);
  const progress = groundHandlingProgress(handling, serviceType, now);

  return (
    <p className="mt-2 w-0 min-w-full text-xs text-gray-500 dark:text-gray-400">
      <span className="font-bold text-gray-700 dark:text-gray-200">{title}</span>{" "}
      {progress.kind === "estimate" ? (
        <>
          ends about{" "}
          <span className="tabular-nums text-gray-700 dark:text-gray-200">
            <FormattedIcaoTime date={progress.at} />
          </span>
          , in {formatCompactDuration(durationMinutes(now, progress.at))}, per GSX
        </>
      ) : progress.kind === "finishingUp" ? (
        "is finishing up in GSX"
      ) : (
        "is under way in GSX, estimating the end"
      )}
    </p>
  );
}
