import { Button } from "flowbite-react";
import React from "react";
import { pageCount, pageRangeLabel } from "~/shared/lib/tablePages";

type Props = {
  page: number;
  pageSize: number;
  total: number | null;
  onPageChange: (page: number) => void;
};

export function DataTablePager({ page, pageSize, total, onPageChange }: Props) {
  return (
    <nav
      aria-label="Pages"
      className="flex h-13 items-center justify-between gap-3 border-t border-gray-200 px-3 dark:border-gray-800"
    >
      <span className="text-xs tabular-nums text-gray-500 dark:text-gray-400">
        {total !== null && pageRangeLabel(page, pageSize, total)}
      </span>
      <span className="flex gap-1.5">
        <Button color="light" size="xs" disabled={total === null || page <= 1} onClick={() => onPageChange(page - 1)}>
          Previous
        </Button>
        <Button
          color="light"
          size="xs"
          disabled={total === null || page >= pageCount(total, pageSize)}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </span>
    </nav>
  );
}
