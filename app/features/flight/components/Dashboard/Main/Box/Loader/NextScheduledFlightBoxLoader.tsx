import React from "react";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";

const BLOCK = "rounded bg-gray-200 dark:bg-gray-700";

export function NextScheduledFlightBoxLoader() {
  return (
    <TintedCard title="Next scheduled flight" className="animate-pulse motion-reduce:animate-none">
      <div className="flex justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className={`h-6 w-24 ${BLOCK}`} />
          <div className={`h-3.5 w-32 ${BLOCK}`} />
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className={`h-5 w-16 ${BLOCK}`} />
          <div className={`h-3.5 w-20 ${BLOCK}`} />
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] items-center gap-3">
        <div className="flex flex-col gap-1.5">
          <div className={`h-6 w-14 ${BLOCK}`} />
          <div className={`h-3 w-20 ${BLOCK}`} />
        </div>
        <div className="h-px bg-gray-200 dark:bg-gray-700" />
        <div className="flex flex-col items-end gap-1.5">
          <div className={`h-6 w-14 ${BLOCK}`} />
          <div className={`h-3 w-20 ${BLOCK}`} />
        </div>
      </div>
    </TintedCard>
  );
}
