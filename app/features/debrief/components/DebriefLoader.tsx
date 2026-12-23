import React from "react";
import { twMerge } from "tailwind-merge";
import { DEBRIEF_PAGE, PART_CARD, PART_COLUMNS } from "~/features/debrief/components/Section/debriefLayout";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

const BAR = "rounded bg-gray-200 dark:bg-gray-700";

export function DebriefLoader() {
  return (
    <div role="status" data-wide-page className={DEBRIEF_PAGE}>
      <span className="sr-only">Loading the debrief</span>
      {["Takeoff", "Landing"].map((title) => (
        <TintedCard
          key={title}
          title={title}
          className={twMerge(PART_CARD, "animate-pulse motion-reduce:animate-none")}
        >
          <div className={PART_COLUMNS}>
            {[0, 1, 2].map((tile) => (
              <div key={tile} className={twMerge(TINTED_TILE, "min-h-24 justify-between p-3")}>
                <div className={twMerge(BAR, "h-3 w-28")} />
                <div className={twMerge(BAR, "h-8 w-full")} />
              </div>
            ))}
          </div>
        </TintedCard>
      ))}
    </div>
  );
}
