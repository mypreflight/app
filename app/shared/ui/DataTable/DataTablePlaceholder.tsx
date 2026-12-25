import React from "react";
import { twMerge } from "tailwind-merge";
import type { CellPlaceholder, DataTableColumn } from "~/shared/ui/DataTable/dataTable.model";
import { STAND_IN_HEIGHT } from "~/shared/ui/DataTable/standInHeight";

const BLOCK = "block animate-pulse rounded bg-gray-200/70 motion-reduce:animate-none dark:bg-gray-800";
const ROWS = ["first", "second", "third", "fourth"];
const GROUPED_ROWS = 3;
const UNGROUPED_ROWS = 4;
const STACKED_ROWS = 2;
const RULE = "border-gray-200 dark:border-gray-800";

type LinesProps = {
  isEnd?: boolean;
};

function Lines({ isEnd = false }: LinesProps) {
  return (
    <span className={twMerge("flex min-w-0 flex-1 flex-col gap-2", isEnd && "items-end")}>
      <span className={twMerge(BLOCK, "h-3 w-3/5 max-w-24")} />
      <span className={twMerge(BLOCK, "h-2 w-4/5 max-w-32")} />
    </span>
  );
}

type CellProps = {
  kind: CellPlaceholder;
};

function Cell({ kind }: CellProps) {
  switch (kind) {
    case "tile":
      return (
        <>
          <span className={twMerge(BLOCK, "h-7 w-8 shrink-0 rounded-md")} />
          <Lines />
        </>
      );
    case "face":
      return (
        <>
          <span className={twMerge(BLOCK, "size-7 shrink-0 rounded-full")} />
          <Lines />
        </>
      );
    case "ends":
      return (
        <>
          <Lines />
          <Lines isEnd={true} />
        </>
      );
    case "bar":
      return <span className={twMerge(BLOCK, "h-1 w-full")} />;
    case "status":
      return (
        <>
          <span className={twMerge(BLOCK, "size-2 shrink-0 rounded-full")} />
          <span className={twMerge(BLOCK, "h-3 w-3/5")} />
        </>
      );
    case "lines":
      return <Lines />;
  }
}

type PlaceholderColumn = Pick<DataTableColumn<never>, "key" | "weight" | "placeholder">;

type Props = {
  columns: PlaceholderColumn[];
  isGrouped: boolean;
  isStacked: boolean;
};

export function DataTablePlaceholder({ columns, isGrouped, isStacked }: Props) {
  const weights = columns.map(({ weight }) => `minmax(0, ${weight}fr)`).join(" ");
  const rowCount = isStacked ? STACKED_ROWS : isGrouped ? GROUPED_ROWS : UNGROUPED_ROWS;

  return (
    <div
      aria-hidden={true}
      className={twMerge("table-placeholder flex flex-col", isStacked ? STAND_IN_HEIGHT.stacked : STAND_IN_HEIGHT.wide)}
    >
      {isGrouped && (
        <div className="flex h-10 shrink-0 items-center bg-gray-50 px-3 dark:bg-gray-950/60">
          <span className={twMerge(BLOCK, "h-3 w-28")} />
        </div>
      )}
      {ROWS.slice(0, rowCount).map((row) => (
        <div
          key={row}
          className={twMerge(
            "grid flex-1 border-t first:border-t-0",
            RULE,
            isStacked && "grid-cols-2 content-evenly gap-x-4 px-3",
          )}
          style={isStacked ? undefined : { gridTemplateColumns: weights }}
        >
          {columns.map(({ key, placeholder = "lines" }) => (
            <span key={key} className={twMerge("flex min-w-0 items-center gap-2.5", !isStacked && "px-3")}>
              <Cell kind={placeholder} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
