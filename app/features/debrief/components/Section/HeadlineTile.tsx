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
    <div
      className={twMerge(
        TINTED_TILE,
        "relative h-44 overflow-hidden p-0 @min-[60rem]:h-auto @min-[60rem]:min-h-0 @min-[60rem]:flex-1",
      )}
    >
      <div className="absolute inset-0">{children}</div>
      <div className="pointer-events-none relative px-2.5 py-1.5">
        <h3 className="text-xs font-semibold text-gray-900 dark:text-white">{title}</h3>
        <p className={twMerge(TINTED_FIGURE, "text-5xl/none")}>
          {value}
          <span className="ms-0.5 text-base font-normal text-gray-500 dark:text-gray-400">{unit}</span>
        </p>
        {note !== undefined && <p className={TINTED_MUTED}>{note}</p>}
      </div>
    </div>
  );
}
