import React from "react";
import { twMerge } from "tailwind-merge";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

const BAR = "rounded bg-gray-200 dark:bg-gray-700";

export function DebriefLoader() {
  return (
    <div role="status" data-wide-page className="flex flex-col gap-4">
      <span className="sr-only">Loading the debrief</span>
      <TintedCard title="Debrief" className="@container animate-pulse motion-reduce:animate-none">
        <div className="flex flex-col gap-2">
          <div className={twMerge(BAR, "h-7 w-32")} />
          <div className={twMerge(BAR, "h-3 w-48")} />
        </div>
        <div className="grid grid-cols-2 gap-3 @xl:grid-cols-3">
          {[0, 1, 2].map((tile) => (
            <div key={tile} className={twMerge(TINTED_TILE, "gap-2 px-3 py-3 @max-xl:last:col-span-2")}>
              <div className={twMerge(BAR, "h-3 w-16")} />
              <div className={twMerge(BAR, "h-4 w-20")} />
            </div>
          ))}
        </div>
      </TintedCard>
      <TintedCard title="Profile" className="animate-pulse motion-reduce:animate-none">
        <div className={twMerge(TINTED_TILE, "h-72")} />
      </TintedCard>
    </div>
  );
}
