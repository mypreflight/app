import React, { type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { TINTED_FIGURE, TINTED_MUTED, TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  title: string;
  value: string;
  unit: string;
  note?: string;
  children: ReactNode;
};

export function HeadlineTile({ title, value, unit, note, children }: Props) {
  return (
    <div className={twMerge(TINTED_TILE, "shrink-0 flex-row items-center gap-3 px-2.5 py-1.5")}>
      <div className="shrink-0">
        <h3 className="text-xs font-semibold text-gray-900 dark:text-white">{title}</h3>
        <p className={twMerge(TINTED_FIGURE, "text-5xl/none")}>
          {value}
          <span className="ms-0.5 text-base font-normal text-gray-500 dark:text-gray-400">{unit}</span>
        </p>
        {note !== undefined && <p className={TINTED_MUTED}>{note}</p>}
      </div>
      <dl className="min-w-0 flex-1 divide-y divide-gray-200/80 dark:divide-gray-800">{children}</dl>
    </div>
  );
}
