import { Button, Table, TableBody, TableCell, TableHead, TableHeadCell, TableRow } from "flowbite-react";
import React, { type ReactNode, useId, useState } from "react";
import { LuChevronDown } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { useElementSize } from "~/shared/hooks/useElementSize";
import { type GroupedRows, groupRows } from "~/shared/lib/rowGroups";
import { DataTablePager } from "~/shared/ui/DataTable/DataTablePager";
import { DataTablePlaceholder } from "~/shared/ui/DataTable/DataTablePlaceholder";
import type { DataTableColumn, EmptyRow, ListOrder, Noun, RowGroup } from "~/shared/ui/DataTable/dataTable.model";
import { EmptyRowMessage } from "~/shared/ui/DataTable/EmptyRowMessage";
import { NoMatchIllustration } from "~/shared/ui/DataTable/NoMatchIllustration";
import { OrderButton } from "~/shared/ui/DataTable/OrderButton";
import { LinkedTableRow } from "~/shared/ui/Table/LinkedTableRow";
import { dataTableTheme } from "~/styles/theme";

const COLUMNS_FIT_FROM = 880;
const EVERY_COLUMN_FITS_FROM = 1040;

type Props<Row> = {
  columns: DataTableColumn<Row>[];
  rows: Row[] | null;
  rowKey: (row: Row) => string;
  rowHref: (row: Row) => string | null;
  rowLabel: (row: Row) => string;
  stackedRow: (row: Row) => ReactNode;
  groupOf: ((row: Row) => RowGroup) | null;
  columnsFitFrom?: number;
  noun: Noun;
  emptyRow: EmptyRow;
  noMatchRow?: EmptyRow;
  total: number;
  matching: number;
  activeFilterCount: number;
  isLoading: boolean;
  onClearFilters: () => void;
  order?: ListOrder;
  onOrderChange?: (order: ListOrder) => void;
  action?: ReactNode;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
};

type RowsProps<Row> = Pick<Props<Row>, "rowKey" | "rowHref"> & {
  groups: GroupedRows<Row>[];
  standIn: ReactNode;
};

type WideRowsProps<Row> = RowsProps<Row> & Pick<Props<Row>, "columns">;

type StackedRowsProps<Row> = RowsProps<Row> & Pick<Props<Row>, "rowLabel" | "stackedRow">;

const HEADER_LOOK = "bg-gray-50 dark:bg-gray-800/50";
const GROUP_LOOK = "bg-gray-50 text-gray-600 dark:bg-gray-950/60 dark:text-gray-300";

function countLabel(noun: Noun, matching: number, total: number, isFiltered: boolean): string {
  if (total === 0 && !isFiltered) return `No ${noun.many}`;

  const counted = `${total.toLocaleString("en-US")} ${total === 1 ? noun.one : noun.many}`;

  return isFiltered ? `${matching.toLocaleString("en-US")} of ${counted}` : counted;
}

function noMatchRowOf({ one, many }: Noun): EmptyRow {
  return {
    illustration: <NoMatchIllustration />,
    title: `No ${many} match these filters`,
    text: `Clear them to see every ${one} in this list.`,
  };
}

function WideRows<Row>({ columns, groups, standIn, rowKey, rowHref }: WideRowsProps<Row>) {
  const weight = columns.reduce((sum, column) => sum + column.weight, 0);

  return (
    <Table theme={dataTableTheme}>
      <TableHead>
        <TableRow>
          {columns.map(({ key, header, weight: own }) => (
            <TableHeadCell key={key} scope="col" style={{ width: `${(own / weight) * 100}%` }}>
              {header}
            </TableHeadCell>
          ))}
        </TableRow>
      </TableHead>
      {groups.map(({ key, group, rows }) => (
        <TableBody
          key={key}
          className="divide-y divide-gray-200 border-t border-gray-200 first-of-type:border-t-0 dark:divide-gray-800 dark:border-gray-800"
        >
          {group !== null && (
            <TableRow>
              <th
                scope="rowgroup"
                colSpan={columns.length}
                className={twMerge("h-10 px-3 text-left text-sm font-normal", GROUP_LOOK)}
              >
                {group.label}
              </th>
            </TableRow>
          )}
          {rows.map((row) => (
            <LinkedTableRow key={rowKey(row)} to={rowHref(row)}>
              {columns.map((column) => (
                <TableCell key={column.key}>{column.cell(row)}</TableCell>
              ))}
            </LinkedTableRow>
          ))}
        </TableBody>
      ))}
      {standIn !== null && (
        <TableBody>
          <TableRow>
            <td colSpan={columns.length} className="p-0">
              {standIn}
            </td>
          </TableRow>
        </TableBody>
      )}
    </Table>
  );
}

function StackedRows<Row>({ groups, standIn, rowKey, rowHref, rowLabel, stackedRow }: StackedRowsProps<Row>) {
  if (standIn !== null) return <div className="border-t border-gray-200 dark:border-gray-800">{standIn}</div>;

  return groups.map(({ key, group, rows }) => (
    <section key={key}>
      {group !== null && (
        <h2 className={twMerge("border-t border-gray-200 px-3 py-2.5 text-sm dark:border-gray-800", GROUP_LOOK)}>
          {group.label}
        </h2>
      )}
      <ul>
        {rows.map((row) => {
          const href = rowHref(row);

          return (
            <li
              key={rowKey(row)}
              className={twMerge(
                "relative border-t border-gray-200 px-3 py-3 dark:border-gray-800",
                href !== null && "transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/60",
              )}
            >
              {href !== null && (
                <Link to={href} viewTransition aria-label={rowLabel(row)} className="absolute inset-0" />
              )}
              {stackedRow(row)}
            </li>
          );
        })}
      </ul>
    </section>
  ));
}

export function DataTable<Row>({
  columns,
  rows,
  groupOf,
  columnsFitFrom = COLUMNS_FIT_FROM,
  noun,
  emptyRow,
  noMatchRow = noMatchRowOf(noun),
  total,
  matching,
  activeFilterCount,
  isLoading,
  onClearFilters,
  order,
  onOrderChange,
  action,
  page,
  pageSize,
  onPageChange,
  rowKey,
  rowHref,
  rowLabel,
  stackedRow,
}: Props<Row>) {
  const { ref, width } = useElementSize<HTMLElement>();
  const [showsFilters, setShowsFilters] = useState(false);
  const filtersId = useId();
  const isStacked = width > 0 && width < columnsFitFrom;
  const isFiltered = activeFilterCount > 0;
  const groups = groupRows(rows ?? [], groupOf);
  const shownColumns = columns.filter(({ isWideOnly }) => !isWideOnly || width >= EVERY_COLUMN_FITS_FROM);
  const clearFilters = isFiltered && (
    <Button color="light" size="xs" onClick={onClearFilters}>
      Clear filters
    </Button>
  );
  const message = isFiltered ? { ...noMatchRow, action: clearFilters } : emptyRow;
  const standIn =
    rows === null ? (
      <DataTablePlaceholder columns={shownColumns} isGrouped={groupOf !== null} isStacked={isStacked} />
    ) : rows.length === 0 ? (
      <EmptyRowMessage row={message} isStacked={isStacked} />
    ) : null;

  return (
    <section
      ref={ref}
      aria-label={noun.many}
      aria-busy={isLoading || rows === null}
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
    >
      <div
        className={twMerge(
          "flex min-h-13 flex-wrap items-center justify-between gap-2 px-3 py-2",
          HEADER_LOOK,
          !isStacked && "border-b border-gray-200 dark:border-gray-800",
        )}
      >
        <span aria-live="polite" className="text-sm font-semibold tabular-nums text-gray-900 dark:text-white">
          {rows === null ? "Loading…" : countLabel(noun, matching, total, isFiltered)}
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          {clearFilters}
          {isStacked && (
            <Button
              color="light"
              size="xs"
              aria-expanded={showsFilters}
              aria-controls={filtersId}
              onClick={() => setShowsFilters(!showsFilters)}
            >
              {isFiltered ? `Filters ${activeFilterCount}` : "Filters"}
              <LuChevronDown
                className={twMerge("ms-1.5 size-3.5 transition-transform", showsFilters && "rotate-180")}
                aria-hidden={true}
              />
            </Button>
          )}
          {order !== undefined && onOrderChange !== undefined && <OrderButton order={order} onChange={onOrderChange} />}
          {action}
        </span>
      </div>

      {isStacked && showsFilters && (
        <div
          id={filtersId}
          className="grid grid-cols-1 gap-px border-t border-gray-200 bg-gray-200 min-[380px]:grid-cols-2 dark:border-gray-800 dark:bg-gray-800"
        >
          {columns
            .filter(({ isFilter }) => isFilter)
            .map(({ key, header }) => (
              <div key={key} className="min-w-0 bg-white dark:bg-gray-900">
                <div className={HEADER_LOOK}>{header}</div>
              </div>
            ))}
        </div>
      )}

      <div className={twMerge("transition-opacity", isLoading && rows !== null && "opacity-60")}>
        {isStacked ? (
          <StackedRows
            groups={groups}
            standIn={standIn}
            rowKey={rowKey}
            rowHref={rowHref}
            rowLabel={rowLabel}
            stackedRow={stackedRow}
          />
        ) : (
          <WideRows columns={shownColumns} groups={groups} standIn={standIn} rowKey={rowKey} rowHref={rowHref} />
        )}
      </div>

      <DataTablePager
        page={page}
        pageSize={pageSize}
        total={rows === null ? null : matching}
        onPageChange={onPageChange}
      />
    </section>
  );
}
