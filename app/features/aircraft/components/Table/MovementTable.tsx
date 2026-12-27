import React, { type ReactNode, useMemo } from "react";
import { MovementFlightCell } from "~/features/aircraft/components/Table/MovementFlightCell";
import { RepositionDistanceCell } from "~/features/aircraft/components/Table/RepositionDistanceCell";
import { RepositionEndCell } from "~/features/aircraft/components/Table/RepositionEndCell";
import { useAircraftFlights } from "~/features/aircraft/hooks/useAircraftFlights";
import { type AircraftReposition, RepositionStatus, RepositionType } from "~/features/aircraft/model/aircraft.model";
import { type AircraftMovement, REPOSITIONED } from "~/features/aircraft/model/aircraftMovement.model";
import {
  arrivalOf,
  departureOf,
  MOVEMENT_FILTERS,
  movementsInOrder,
  movementsOf,
  statusOf,
} from "~/features/aircraft/model/calculation/movementTable.calculation";
import { useAirportOptions } from "~/features/airport/hooks/useAirportOptions";
import { operationsLinks } from "~/features/flight/components/List/FlightListLinks";
import { FlightBlockCell } from "~/features/flight/components/Table/Cell/FlightBlockCell";
import { FlightEndCell } from "~/features/flight/components/Table/Cell/FlightEndCell";
import { FlightStateCell } from "~/features/flight/components/Table/Cell/FlightStateCell";
import { BlankLogbookIllustration } from "~/features/flight/components/Table/EmptyRow/BlankLogbookIllustration";
import { translateStatus } from "~/features/flight/i18n";
import { statusToneOf } from "~/features/flight/model/calculation/flightTable.calculation";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { useFilteredRows } from "~/shared/hooks/useFilteredRows";
import { useTableParams } from "~/shared/hooks/useTableParams";
import { dayRangeOf } from "~/shared/lib/dayRange";
import { ChoiceColumnFilter } from "~/shared/ui/DataTable/ChoiceColumnFilter";
import { ColumnHeading } from "~/shared/ui/DataTable/ColumnHeading";
import { DataTable } from "~/shared/ui/DataTable/DataTable";
import { DateColumnFilter } from "~/shared/ui/DataTable/DateColumnFilter";
import type { DataTableColumn, EmptyRow, FilterOption, ListOrder } from "~/shared/ui/DataTable/dataTable.model";
import { StatusDot } from "~/shared/ui/DataTable/StatusDot";
import { TextColumnFilter } from "~/shared/ui/DataTable/TextColumnFilter";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";

const PAGE_SIZE = 10;
const COLUMNS_FIT_FROM = 700;
const NO_MOVEMENTS: AircraftMovement[] = [];
const FLIGHTS = { one: "flight", many: "flights" };
const FLIGHTS_AND_REPOSITIONS = { one: "movement", many: "movements" };

const EMPTY_ROW: EmptyRow = {
  illustration: <BlankLogbookIllustration />,
  title: "No flights yet",
  text: "A flight appears here as soon as it is planned on this aircraft.",
};

type Props = {
  aircraftId: string;
  repositions: AircraftReposition[];
};

function statusOptionsOf(movements: AircraftMovement[]): FilterOption[] {
  const present = new Set(movements.map(statusOf));
  const flightStatuses = Object.values(FlightStatus)
    .filter((status) => present.has(status))
    .map((status) => ({
      value: status,
      label: translateStatus(status),
      lead: <StatusDot tone={statusToneOf(status)} />,
    }));

  return present.has(REPOSITIONED)
    ? [...flightStatuses, { value: REPOSITIONED, label: "Repositioned", lead: <StatusDot tone="hollow" /> }]
    : flightStatuses;
}

function flightOf(movement: AircraftMovement): ReactNode {
  if (movement.kind === "flight") return <MovementFlightCell flight={movement.flight} />;

  return <span className="block text-gray-500 dark:text-gray-400">No flight</span>;
}

function dateOf({ time }: AircraftMovement): ReactNode {
  const year = time.getUTCFullYear();
  const isPastYear = year < new Date().getUTCFullYear();

  return (
    <span className="block min-w-0 tabular-nums">
      <span className="block font-mono font-semibold text-gray-900 dark:text-white">
        {dateToIcaoDate(time).slice(0, 5)}
      </span>
      {isPastYear && <span className="block text-xs/4 text-gray-500 dark:text-gray-400">{year}</span>}
    </span>
  );
}

function fromOf(movement: AircraftMovement): ReactNode {
  if (movement.kind === "flight") {
    return <FlightEndCell flight={movement.flight} end="departure" links={operationsLinks} />;
  }

  return <RepositionEndCell airport={movement.reposition.departureAirport} />;
}

function blockOf(movement: AircraftMovement): ReactNode {
  if (movement.kind === "flight") return <FlightBlockCell flight={movement.flight} />;

  return <RepositionDistanceCell distance={movement.reposition.distance} />;
}

function toOf(movement: AircraftMovement): ReactNode {
  if (movement.kind === "flight") {
    return <FlightEndCell flight={movement.flight} end="arrival" links={operationsLinks} />;
  }

  return <RepositionEndCell airport={movement.reposition.destinationAirport} />;
}

function stateOf(movement: AircraftMovement): ReactNode {
  if (movement.kind === "flight") return <FlightStateCell flight={movement.flight} />;

  const { status, type } = movement.reposition;

  return (
    <span className="block min-w-0">
      <span className="flex min-w-0 items-center gap-2">
        <StatusDot tone="hollow" />
        <span className="truncate text-gray-900 dark:text-white">
          {status === RepositionStatus.Pending ? "Repositioning" : "Repositioned"}
        </span>
      </span>
      <span className="ms-4 block truncate text-xs/4 text-gray-500 dark:text-gray-400">
        {type === RepositionType.DeadHeadManual ? "By Operations" : "At check-in"}
      </span>
    </span>
  );
}

function labelOf(movement: AircraftMovement): string {
  if (movement.kind === "reposition") return "Repositioned";

  const { flightNumber, departureAirport, destinationAirport, status, serviceType } = movement.flight;

  return `${flightNumber}, ${departureAirport.iataCode} to ${destinationAirport.iataCode}, ${translateStatus(status, serviceType)}`;
}

function hrefOf(movement: AircraftMovement): string | null {
  return movement.kind === "flight" ? operationsLinks.flight(movement.flight) : null;
}

export function MovementTable({ aircraftId, repositions }: Props) {
  const { flights, hasFailed, retry } = useAircraftFlights(aircraftId);
  const { params } = useTableParams();
  const order: ListOrder = params.get("order") === "oldest" ? "oldest" : "newest";
  const movements = useMemo(
    () => (flights === null ? NO_MOVEMENTS : movementsInOrder(movementsOf(flights, repositions), order)),
    [flights, repositions, order],
  );
  const table = useFilteredRows(movements, MOVEMENT_FILTERS, PAGE_SIZE);
  const everyAirport = useAirportOptions();
  const departures = useMemo(() => {
    const used = new Set(movements.map(departureOf));

    return everyAirport.filter(({ value }) => used.has(value));
  }, [everyAirport, movements]);
  const arrivals = useMemo(() => {
    const used = new Set(movements.map(arrivalOf));

    return everyAirport.filter(({ value }) => used.has(value));
  }, [everyAirport, movements]);
  const statuses = useMemo(() => statusOptionsOf(movements), [movements]);
  const hasRepositions = movements.some(({ kind }) => kind === "reposition");

  if (hasFailed) return <LoadFailedState title="Flights could not be retrieved." onRetry={retry} />;

  const columns: DataTableColumn<AircraftMovement>[] = [
    {
      key: "flight",
      weight: 142,
      isFilter: true,
      header: (
        <TextColumnFilter
          label="Flight"
          placeholder="No. or pilot"
          value={table.params.get("search") ?? ""}
          onChange={(value) => table.choose("search", value === "" ? [] : [value])}
        />
      ),
      cell: flightOf,
    },
    {
      key: "date",
      weight: 114,
      isFilter: true,
      header: (
        <DateColumnFilter
          label="Date"
          hint="Off-block, UTC"
          range={dayRangeOf(table.params.get("from"), table.params.get("to"))}
          onChange={({ from, to }) =>
            table.setParams({ from: from === null ? [] : [from], to: to === null ? [] : [to] })
          }
        />
      ),
      cell: dateOf,
    },
    {
      key: "from",
      weight: 152,
      placeholder: "ends",
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="From"
          restingValue="Any airport"
          searchPlaceholder="City, name or code"
          options={departures}
          values={table.valuesOf("departure")}
          onChange={(values) => table.choose("departure", values)}
        />
      ),
      cell: fromOf,
    },
    {
      key: "block",
      weight: 92,
      placeholder: "bar",
      header: <ColumnHeading label="Block" />,
      cell: blockOf,
    },
    {
      key: "to",
      weight: 192,
      placeholder: "ends",
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="To"
          restingValue="Any airport"
          searchPlaceholder="City, name or code"
          options={arrivals}
          values={table.valuesOf("arrival")}
          onChange={(values) => table.choose("arrival", values)}
        />
      ),
      cell: toOf,
    },
    {
      key: "status",
      weight: 146,
      placeholder: "status",
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Status"
          restingValue="Any status"
          options={statuses}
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
      rows={flights === null ? null : table.rows}
      rowKey={({ id }) => id}
      rowHref={hrefOf}
      rowLabel={labelOf}
      stackedRow={(movement) => (
        <div className="grid grid-cols-[minmax(0,1fr)_4.25rem_minmax(0,1fr)] items-start gap-3 text-sm">
          {flightOf(movement)}
          <div className="text-center">{dateOf(movement)}</div>
          {stateOf(movement)}
          {fromOf(movement)}
          {blockOf(movement)}
          {toOf(movement)}
        </div>
      )}
      groupOf={null}
      columnsFitFrom={COLUMNS_FIT_FROM}
      noun={hasRepositions ? FLIGHTS_AND_REPOSITIONS : FLIGHTS}
      emptyRow={EMPTY_ROW}
      total={movements.length}
      matching={table.matching}
      activeFilterCount={table.activeFilterCount}
      isLoading={false}
      onClearFilters={() => table.clearFilters()}
      order={order}
      onOrderChange={(next) => table.choose("order", next === "oldest" ? ["oldest"] : [])}
      page={table.page}
      pageSize={PAGE_SIZE}
      onPageChange={table.setPage}
    />
  );
}
