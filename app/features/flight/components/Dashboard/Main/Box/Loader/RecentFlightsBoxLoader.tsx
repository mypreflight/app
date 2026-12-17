import React from "react";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

const ROWS = ["first", "second", "third"];
const BLOCK = "rounded bg-gray-200 dark:bg-gray-700";

export function RecentFlightsBoxLoader() {
  return (
    <TintedCard title="Recent flights" className="animate-pulse motion-reduce:animate-none">
      <div className={`${TINTED_TILE} py-1`}>
        {ROWS.map((row) => (
          <div key={row} className="flex items-center gap-3 px-3 py-2.5">
            <div className={`size-7 ${BLOCK}`} />
            <div className={`h-3.5 w-14 ${BLOCK}`} />
            <div className={`ms-auto h-3.5 w-20 ${BLOCK}`} />
            <div className={`h-3 w-10 ${BLOCK}`} />
          </div>
        ))}
      </div>
    </TintedCard>
  );
}
