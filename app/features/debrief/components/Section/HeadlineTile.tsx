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
    <div className={twMerge(TINTED_TILE, "shrink-0 gap-2 px-2.5 py-2")}>
      <div className="flex items-end gap-3">
        <p className={twMerge(TINTED_FIGURE, "text-5xl/10")}>
          {value}
          <span className="ms-0.5 text-base font-normal text-gray-500 dark:text-gray-400">{unit}</span>
        </p>
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-gray-900 dark:text-white">{title}</h3>
          {note !== undefined && <p className={twMerge(TINTED_MUTED, "truncate")}>{note}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}
