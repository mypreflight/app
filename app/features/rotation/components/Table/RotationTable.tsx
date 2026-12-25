import { Button } from "flowbite-react";
import React, { useMemo } from "react";
import { HiPlus } from "react-icons/hi";
import { Link } from "react-router";
import { useAirportOptions } from "~/features/airport/hooks/useAirportOptions";
import { CrewAvatar } from "~/features/flight/components/Crew/CrewAvatar";
import { OpenRotationIllustration } from "~/features/rotation/components/Table/OpenRotationIllustration";
import { RotationRouteCell } from "~/features/rotation/components/Table/RotationRouteCell";
import {
  hasGap,
  inOrder,
  ROTATION_FILTERS,
  rotationToneOf,
} from "~/features/rotation/model/calculation/rotationTable.calculation";
import { type Rotation, RotationStatus } from "~/features/rotation/model/rotation.model";
import { toHuman } from "~/i18n/translate";
import { useFilteredRows } from "~/shared/hooks/useFilteredRows";
import { useTableParams } from "~/shared/hooks/useTableParams";
import { isSameUtcDay } from "~/shared/lib/date";
import { dayRangeOf } from "~/shared/lib/dayRange";
import { formatClockDuration } from "~/shared/lib/time";
import { ChoiceColumnFilter } from "~/shared/ui/DataTable/ChoiceColumnFilter";
import { ColumnHeading } from "~/shared/ui/DataTable/ColumnHeading";
import { DataTable } from "~/shared/ui/DataTable/DataTable";
import { DateColumnFilter } from "~/shared/ui/DataTable/DateColumnFilter";
import type { DataTableColumn, EmptyRow, FilterOption, ListOrder } from "~/shared/ui/DataTable/dataTable.model";
import { StatusDot } from "~/shared/ui/DataTable/StatusDot";
import { TextColumnFilter } from "~/shared/ui/DataTable/TextColumnFilter";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

const PAGE_SIZE = 25;
const NOUN = { one: "rotation", many: "rotations" };

const STATUS_OPTIONS: FilterOption[] = Object.values(RotationStatus).map((status) => ({
  value: status,
  label: toHuman.rotation.status(status),
  lead: <StatusDot tone={rotationToneOf(status)} />,
}));

const EMPTY_ROW: EmptyRow = {
  illustration: <OpenRotationIllustration />,
  title: "No rotations",
  text: "Create a rotation to give one pilot several flights in a row.",
};

type Props = {
  operatorId: string;
  rotations: Rotation[];
  pilotNames: Record<string, string>;
  onCreate: () => void;
};

export function RotationTable({ operatorId, rotations, pilotNames, onCreate }: Props) {
  const { params } = useTableParams();
  const order: ListOrder = params.get("order") === "oldest" ? "oldest" : "newest";
  const sorted = useMemo(() => inOrder(rotations, order), [rotations, order]);
  const table = useFilteredRows(sorted, ROTATION_FILTERS, PAGE_SIZE);
  const everyAirport = useAirportOptions();
  const airports = useMemo(() => {
    const visited = new Set(
      rotations.flatMap(({ legs }) => legs.flatMap(({ departure, arrival }) => [departure.id, arrival.id])),
    );

    return everyAirport.filter(({ value }) => visited.has(value));
  }, [everyAirport, rotations]);
  const pilots = useMemo(
    () =>
      Object.entries(pilotNames)
        .map(([id, name]) => ({
          value: id,
          label: name,
          lead: <CrewAvatar name={name} size="sm" tone="flight-deck" />,
        }))
        .sort((left, right) => left.label.localeCompare(right.label)),
    [pilotNames],
  );
  const pathOf = ({ id }: Rotation) => `/operators/${operatorId}/rotations/${id}`;

  const nameOf = (rotation: Rotation) => (
    <span className="block min-w-0">
      <Link
        to={pathOf(rotation)}
        viewTransition
        className="relative z-10 block truncate font-semibold text-gray-900 transition-colors hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
      >
        {rotation.name}
      </Link>
      <span className="block text-xs/4 text-gray-500 dark:text-gray-400">
        {rotation.legs.length} {rotation.legs.length === 1 ? "leg" : "legs"}
      </span>
    </span>
  );

  const datesOf = ({ orderedLegs }: Rotation) => {
    const start = orderedLegs[0]?.offBlockTime;
    const end = orderedLegs.at(-1)?.onBlockTime;
    if (start === undefined || end === undefined) return <span className="text-gray-500 dark:text-gray-400">–</span>;

    const first = dateToIcaoDate(start).slice(0, 5);

    return (
      <span className="block min-w-0 font-mono">
        <span className="block font-semibold text-gray-900 dark:text-white">
          {isSameUtcDay(start, end) ? first : `${first}–${dateToIcaoDate(end).slice(0, 5)}`}
        </span>
        <span className="block text-xs/4 text-gray-500 dark:text-gray-400">{start.getUTCFullYear()}</span>
      </span>
    );
  };

  const pilotOf = ({ pilotId }: Rotation) => {
    const name = pilotNames[pilotId];
    if (name === undefined) return <span className="text-gray-500 dark:text-gray-400">–</span>;

    return (
      <span className="flex min-w-0 items-center gap-2.5">
        <CrewAvatar name={name} size="sm" tone="flight-deck" />
        <span className="truncate text-gray-900 dark:text-white">{name}</span>
      </span>
    );
  };

  const statusOf = ({ status, orderedLegs }: Rotation) => (
    <span className="block min-w-0">
      <span className="flex items-center gap-2 text-gray-900 dark:text-white">
        <StatusDot tone={rotationToneOf(status)} />
        {toHuman.rotation.status(status)}
      </span>
      {hasGap(orderedLegs) && (
        <span className="ms-4 block truncate text-xs/4 font-semibold text-amber-700 dark:text-amber-400">
          Legs don’t connect
        </span>
      )}
    </span>
  );

  const columns: DataTableColumn<Rotation>[] = [
    {
      key: "rotation",
      weight: 232,
      isFilter: true,
      header: (
        <TextColumnFilter
          label="Rotation"
          placeholder="Name or flight number"
          value={table.params.get("search") ?? ""}
          onChange={(value) => table.choose("search", value === "" ? [] : [value])}
        />
      ),
      cell: nameOf,
    },
    {
      key: "dates",
      weight: 140,
      isFilter: true,
      header: (
        <DateColumnFilter
          label="Dates"
          hint="Any leg on these days, UTC"
          range={dayRangeOf(table.params.get("from"), table.params.get("to"))}
          onChange={({ from, to }) =>
            table.setParams({ from: from === null ? [] : [from], to: to === null ? [] : [to] })
          }
        />
      ),
      cell: datesOf,
    },
    {
      key: "route",
      weight: 330,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Route"
          restingValue="Any airport"
          searchPlaceholder="City, name or code"
          options={airports}
          values={table.valuesOf("airport")}
          onChange={(values) => table.choose("airport", values)}
        />
      ),
      cell: ({ orderedLegs }) => <RotationRouteCell legs={orderedLegs} />,
    },
    {
      key: "block",
      weight: 84,
      isWideOnly: true,
      header: <ColumnHeading label="Block" />,
      cell: ({ totalBlockTime }) => (
        <span className="font-mono text-gray-900 dark:text-white">{formatClockDuration(totalBlockTime)}</span>
      ),
    },
    {
      key: "pilot",
      weight: 166,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Pilot"
          restingValue="Any pilot"
          searchPlaceholder="Name"
          options={pilots}
          values={table.valuesOf("pilot")}
          onChange={(values) => table.choose("pilot", values)}
        />
      ),
      cell: pilotOf,
    },
    {
      key: "status",
      weight: 172,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Status"
          restingValue="Any status"
          options={STATUS_OPTIONS}
          values={table.valuesOf("status")}
          onChange={(values) => table.choose("status", values)}
        />
      ),
      cell: statusOf,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={table.rows}
      rowKey={({ id }) => id}
      rowHref={pathOf}
      rowLabel={({ name }) => name}
      stackedRow={(rotation) => (
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          {nameOf(rotation)}
          {statusOf(rotation)}
          <div className="col-span-2">
            <RotationRouteCell legs={rotation.orderedLegs} />
          </div>
          {pilotOf(rotation)}
          {datesOf(rotation)}
        </div>
      )}
      groupOf={null}
      noun={NOUN}
      emptyRow={EMPTY_ROW}
      total={rotations.length}
      matching={table.matching}
      activeFilterCount={table.activeFilterCount}
      isLoading={false}
      onClearFilters={() => table.clearFilters()}
      order={order}
      onOrderChange={(next) => table.choose("order", next === "oldest" ? ["oldest"] : [])}
      action={
        <Button color="indigo" size="xs" className="space-x-1.5" onClick={onCreate}>
          <HiPlus aria-hidden={true} />
          <span>Create rotation</span>
        </Button>
      }
      page={table.page}
      pageSize={PAGE_SIZE}
      onPageChange={table.setPage}
    />
  );
}
