import React, { type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { DebriefTile } from "~/features/debrief/components/Section/DebriefTile";
import { TINTED_FIGURE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  title: string;
  value: string;
  unit: string;
  note?: string;
  children: ReactNode;
};

export function HeadlineTile({ title, value, unit, note, children }: Props) {
  return (
    <DebriefTile title={title} scale={note} className="@container/headline shrink-0">
      <div className="flex flex-col gap-4 [@container(min-height:46rem)]:pt-1 @min-[27rem]/headline:flex-row @min-[27rem]/headline:items-center @min-[38rem]/headline:gap-6">
        <p
          className={twMerge(
            TINTED_FIGURE,
            "shrink-0 text-5xl/10 @min-[27rem]/headline:text-4xl/9 @min-[38rem]/headline:text-5xl/10",
          )}
        >
          {value}
          <span className="ms-0.5 text-base font-normal text-gray-500 dark:text-gray-400">{unit}</span>
        </p>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </DebriefTile>
  );
}
