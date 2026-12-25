import React from "react";
import { twMerge } from "tailwind-merge";
import type { EmptyRow } from "~/shared/ui/DataTable/dataTable.model";
import { STAND_IN_HEIGHT } from "~/shared/ui/DataTable/standInHeight";

type Props = {
  row: EmptyRow;
  isStacked: boolean;
};

export function EmptyRowMessage({ row, isStacked }: Props) {
  return (
    <div
      className={twMerge(
        "table-stand-in flex items-center justify-center px-6",
        isStacked ? "flex-col gap-4 py-6 text-center" : "gap-8 py-3 text-left",
        isStacked ? STAND_IN_HEIGHT.stacked : STAND_IN_HEIGHT.wide,
      )}
    >
      <div className="shrink-0 [&>svg]:h-30 [&>svg]:w-auto">{row.illustration}</div>
      <div className="max-w-75 text-sm text-gray-500 dark:text-gray-400">
        <p className="text-base font-semibold text-balance text-gray-900 dark:text-white">{row.title}</p>
        <p className="mt-1 text-pretty">{row.text}</p>
        {row.action && <div className={twMerge("mt-3 flex", isStacked && "justify-center")}>{row.action}</div>}
      </div>
    </div>
  );
}
