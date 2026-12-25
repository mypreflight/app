import React, { useMemo } from "react";
import { Link } from "react-router";
import type { Airframe } from "~/features/airframe/model/airframe.model";
import { CabinClass, type CabinLayout } from "~/features/cabin-layout/model/cabinLayout.model";
import {
  CABIN_LAYOUT_FILTERS,
  layoutStateOf,
} from "~/features/cabin-layout/model/calculation/cabinLayoutTable.calculation";
import { LayoutState } from "~/features/cabin-layout/model/layoutState.model";
import { CabinSeatIllustration } from "~/features/flight/components/Briefing/PassengersIllustration";
import { OperatorFin } from "~/features/operator/components/OperatorFin";
import type { Operator } from "~/features/operator/model/operator.model";
import { useFilteredRows } from "~/shared/hooks/useFilteredRows";
import { dayRangeOf } from "~/shared/lib/dayRange";
import { ChoiceColumnFilter } from "~/shared/ui/DataTable/ChoiceColumnFilter";
import { ColumnHeading } from "~/shared/ui/DataTable/ColumnHeading";
import { DataTable } from "~/shared/ui/DataTable/DataTable";
import { DateColumnFilter } from "~/shared/ui/DataTable/DateColumnFilter";
import type { DataTableColumn, EmptyRow, FilterOption } from "~/shared/ui/DataTable/dataTable.model";
import { StatusDot } from "~/shared/ui/DataTable/StatusDot";
import { TextColumnFilter } from "~/shared/ui/DataTable/TextColumnFilter";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

const PAGE_SIZE = 25;
const NOUN = { one: "layout", many: "layouts" };
const EMPTY_ROW: EmptyRow = {
  illustration: <CabinSeatIllustration cabin={CabinClass.Business} />,
  title: "The catalogue is empty",
  text: "Refresh it to read the layouts LOPA publishes.",
};

const STATE_OPTIONS: FilterOption[] = [
  { value: LayoutState.InUse, label: "In use", lead: <StatusDot tone="green" /> },
  { value: LayoutState.Withdrawn, label: "Withdrawn", lead: <StatusDot tone="amber" /> },
];

const NO_LAYOUTS: CabinLayout[] = [];

type Props = {
  layouts: CabinLayout[] | null;
  operators: Operator[];
  airframes: Airframe[];
};

function pathOf({ id }: CabinLayout): string {
  return `/cabin-layouts/${id}`;
}

function optionsOf(codes: string[], nameOf: (code: string) => string | undefined): FilterOption[] {
  return [...new Set(codes)]
    .sort((left, right) => left.localeCompare(right))
    .map((code) => ({ value: code, label: nameOf(code) ?? code, shortLabel: code, detail: code }));
}

export function CabinLayoutTable({ layouts: loaded, operators, airframes }: Props) {
  const layouts = loaded ?? NO_LAYOUTS;
  const table = useFilteredRows(layouts, CABIN_LAYOUT_FILTERS, PAGE_SIZE);
  const airlines = useMemo(() => new Map(operators.map((operator) => [operator.iataCode, operator])), [operators]);
  const types = useMemo(() => new Map(airframes.map(({ iataType, name }) => [iataType, name])), [airframes]);
  const airlineOptions = useMemo(
    () =>
      optionsOf(
        layouts.map(({ airlineIata }) => airlineIata),
        (code) => airlines.get(code)?.shortName,
      ),
    [layouts, airlines],
  );
  const typeOptions = useMemo(
    () =>
      optionsOf(
        layouts.map(({ aircraftIata }) => aircraftIata),
        (code) => types.get(code),
      ),
    [layouts, types],
  );

  const identityOf = (layout: CabinLayout) => (
    <span className="block min-w-0">
      <Link
        to={pathOf(layout)}
        viewTransition
        className="relative z-10 block truncate font-mono text-base/5 font-bold text-gray-900 transition-colors hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
      >
        {layout.id}
      </Link>
      {layout.variant !== null && (
        <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">Variant {layout.variant}</span>
      )}
    </span>
  );

  const airlineOf = ({ airlineIata }: CabinLayout) => {
    const operator = airlines.get(airlineIata);

    return (
      <span className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center">
          {operator !== undefined && <OperatorFin operator={operator} />}
        </span>
        <span className="min-w-0">
          <span className="block font-mono text-gray-900 dark:text-white">{airlineIata}</span>
          <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">{operator?.shortName}</span>
        </span>
      </span>
    );
  };

  const typeOf = ({ aircraftIata }: CabinLayout) => (
    <span className="block min-w-0">
      <span className="block font-mono text-gray-900 dark:text-white">{aircraftIata}</span>
      <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">{types.get(aircraftIata)}</span>
    </span>
  );

  const stateOf = (layout: CabinLayout) => {
    const isInUse = layoutStateOf(layout) === LayoutState.InUse;

    return (
      <span className="block min-w-0">
        <span className="flex items-center gap-2 text-gray-900 dark:text-white">
          <StatusDot tone={isInUse ? "green" : "amber"} />
          {isInUse ? "In use" : "Withdrawn"}
        </span>
        {layout.retiredAt !== null && (
          <span className="ms-4 block text-xs/4 text-gray-500 dark:text-gray-400">
            since <FormattedIcaoDate date={new Date(layout.retiredAt)} />
          </span>
        )}
      </span>
    );
  };

  const columns: DataTableColumn<CabinLayout>[] = [
    {
      key: "layout",
      weight: 190,
      isFilter: true,
      header: (
        <TextColumnFilter
          label="Layout"
          placeholder="Layout or source"
          value={table.params.get("search") ?? ""}
          onChange={(value) => table.choose("search", value === "" ? [] : [value])}
        />
      ),
      cell: identityOf,
    },
    {
      key: "airline",
      weight: 210,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Airline"
          restingValue="Any airline"
          searchPlaceholder="Name or IATA code"
          options={airlineOptions}
          values={table.valuesOf("airline")}
          onChange={(values) => table.choose("airline", values)}
        />
      ),
      cell: airlineOf,
    },
    {
      key: "type",
      weight: 210,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Aircraft type"
          restingValue="Any type"
          searchPlaceholder="Name or IATA code"
          options={typeOptions}
          values={table.valuesOf("type")}
          onChange={(values) => table.choose("type", values)}
        />
      ),
      cell: typeOf,
    },
    {
      key: "sources",
      weight: 200,
      isWideOnly: true,
      header: <ColumnHeading label="Read from" />,
      cell: ({ sourceSlugs }) => (
        <span className="block truncate font-mono text-xs text-gray-500 dark:text-gray-400">
          {sourceSlugs.join(", ")}
        </span>
      ),
    },
    {
      key: "firstSeen",
      weight: 140,
      isFilter: true,
      header: (
        <DateColumnFilter
          label="First seen"
          hint="UTC"
          range={dayRangeOf(table.params.get("from"), table.params.get("to"))}
          onChange={({ from, to }) =>
            table.setParams({ from: from === null ? [] : [from], to: to === null ? [] : [to] })
          }
        />
      ),
      cell: ({ firstSeenAt }) => <FormattedIcaoDate date={new Date(firstSeenAt)} />,
    },
    {
      key: "status",
      weight: 150,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Status"
          restingValue="Any status"
          options={STATE_OPTIONS}
          values={table.valuesOf("status")}
          onChange={(values) => table.choose("status", values)}
        />
      ),
      cell: stateOf,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={loaded === null ? null : table.rows}
      rowKey={({ id }) => id}
      rowHref={pathOf}
      rowLabel={({ id }) => id}
      stackedRow={(layout) => (
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          {identityOf(layout)}
          {stateOf(layout)}
          {airlineOf(layout)}
          {typeOf(layout)}
        </div>
      )}
      groupOf={null}
      noun={NOUN}
      emptyRow={EMPTY_ROW}
      total={layouts.length}
      matching={table.matching}
      activeFilterCount={table.activeFilterCount}
      isLoading={false}
      onClearFilters={() => table.clearFilters()}
      page={table.page}
      pageSize={PAGE_SIZE}
      onPageChange={table.setPage}
    />
  );
}
