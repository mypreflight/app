import React, { type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import type { Runway } from "~/features/runway";
import { RunwayThresholdIllustration } from "~/features/runway/components/RunwayThresholdIllustration";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_FIGURE, TINTED_MUTED, TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  runway: Runway;
  airport: string;
  figures: ReactNode;
  aside: ReactNode;
  children: ReactNode;
};

export function RunwayCard({ runway, airport, figures, aside, children }: Props) {
  return (
    <TintedCard title="On the runway" aside={aside} className="@container">
      <div className="grid gap-3 @4xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className={twMerge(TINTED_TILE, "justify-center p-3")}>{children}</div>
        <div className={twMerge(TINTED_TILE, "justify-center p-3")}>
          <div className="flex items-center gap-3 @md:gap-4">
            <RunwayThresholdIllustration
              runway={runway}
              className="h-24 w-18 shrink-0 overflow-hidden rounded-lg @md:h-32 @md:w-24"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <p className={TINTED_MUTED}>
                Runway <span className={TINTED_FIGURE}>{runway.designator}</span> at{" "}
                <span className={TINTED_FIGURE}>{airport}</span>
              </p>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-3 @md:gap-x-4">{figures}</dl>
            </div>
          </div>
        </div>
      </div>
    </TintedCard>
  );
}
