import React, { useCallback, useEffect, useMemo } from "react";
import { useAirportOptions } from "~/features/airport/hooks/useAirportOptions";
import { operationsLinks } from "~/features/flight/components/List/FlightListLinks";
import { FlightBlockCell } from "~/features/flight/components/Table/Cell/FlightBlockCell";
import { FlightCaptainCell } from "~/features/flight/components/Table/Cell/FlightCaptainCell";
import { FlightCell } from "~/features/flight/components/Table/Cell/FlightCell";
import { FlightDateCell } from "~/features/flight/components/Table/Cell/FlightDateCell";
import { FlightEndCell } from "~/features/flight/components/Table/Cell/FlightEndCell";
import { FlightStateCell } from "~/features/flight/components/Table/Cell/FlightStateCell";
import { FLIGHT_EMPTY_ROWS } from "~/features/flight/components/Table/EmptyRow/flightEmptyRows";
import { StackedFlight } from "~/features/flight/components/Table/StackedFlight";
import { useCaptainOptions } from "~/features/flight/hooks/useCaptainOptions";
import { useFlightPage } from "~/features/flight/hooks/useFlightPage";
import { translateFlightFlag, translateStatus } from "~/features/flight/i18n";
import {
  FLIGHT_FLAGS,
  statusGroupsOf,
  statusToneOf,
  statusValuesOf,
} from "~/features/flight/model/calculation/flightTable.calculation";
import type { Flight, FlightPhase, ListedFlightPhase } from "~/features/flight/model/flight.model";
import { FlightFlag } from "~/features/flight/model/flightListQuery.model";
import {
  countFlightFilters,
  FLIGHTS_PER_PAGE,
  toFlightListQuery,
} from "~/features/flight/model/mapper/flightListQuery.mapper";
import { SettingSwitch } from "~/features/user/components/SettingSwitch";
import { useTableParams } from "~/shared/hooks/useTableParams";
import { toIsoDate } from "~/shared/lib/date";
import { weekdayName } from "~/shared/lib/dayRange";
import { pageCount } from "~/shared/lib/tablePages";
import { ChoiceColumnFilter } from "~/shared/ui/DataTable/ChoiceColumnFilter";
import { ColumnHeading } from "~/shared/ui/DataTable/ColumnHeading";
import { DataTable } from "~/shared/ui/DataTable/DataTable";
import { DateColumnFilter } from "~/shared/ui/DataTable/DateColumnFilter";
import type { DataTableColumn, FilterOptionGroup, RowGroup } from "~/shared/ui/DataTable/dataTable.model";
import { GroupedChoiceColumnFilter } from "~/shared/ui/DataTable/GroupedChoiceColumnFilter";
import { StatusDot } from "~/shared/ui/DataTable/StatusDot";
import { TextColumnFilter } from "~/shared/ui/DataTable/TextColumnFilter";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";

const SEARCH_DELAY_MS = 300;
const NO_FLIGHTS: Flight[] = [];
const FILTER_PARAMS = ["search", "departure", "arrival", "captain", "status", "scheduledFrom", "scheduledTo"];
const NOUN = { one: "flight", many: "flights" };

type Props = {
  phase: ListedFlightPhase;
};

function statusOptionsOf(phase: FlightPhase): FilterOptionGroup[] {
  return [
    ...statusGroupsOf(phase).map(({ label, statuses }) => ({
      label,
      options: statuses.map((status) => ({
        value: status,
        label: translateStatus(status),
        lead: <StatusDot tone={statusToneOf(status)} />,
      })),
    })),
    {
      label: "Flagged",
      options: FLIGHT_FLAGS.map((flag) => ({
        value: flag,
        label: translateFlightFlag(flag),
        lead: <StatusDot tone={flag === FlightFlag.Emergency ? "red" : "amber"} />,
      })),
    },
  ];
}

function dayOf({ timesheet }: Flight): RowGroup {
  const day = timesheet.scheduled.offBlockTime;

  return {
    key: toIsoDate(day),
    label: (
      <>
        <span className="font-semibold text-gray-900 dark:text-white">{weekdayName(day)}</span>{" "}
        <span className="font-mono">{dateToIcaoDate(day)}</span>
      </>
    ),
  };
}

function rowLabelOf(flight: Flight): string {
  const { departureAirport, destinationAirport, flightNumber, status, serviceType } = flight;

  return `${flightNumber}, ${departureAirport.iataCode} to ${destinationAirport.iataCode}, ${translateStatus(status, serviceType)}`;
}

export function FlightTable({ phase }: Props) {
  const { params, page, setPage, setParams } = useTableParams();
  const query = useMemo(() => toFlightListQuery(params, statusValuesOf(phase)), [params, phase]);
  const { result, total, isLoading, hasFailed, retry } = useFlightPage(phase, query, page);
  const flights = result?.flights ?? NO_FLIGHTS;
  const matching = result?.totalCount ?? 0;
  const airports = useAirportOptions();
  const captains = useCaptainOptions(flights, query.captain);
  const statusGroups = useMemo(() => statusOptionsOf(phase), [phase]);
  const activeFilterCount = countFlightFilters(query);
  const lastPage = pageCount(matching, FLIGHTS_PER_PAGE);

  useEffect(() => {
    if (!isLoading && result !== null && page > lastPage) setPage(lastPage);
  }, [isLoading, result, page, lastPage, setPage]);

  const search = useCallback((value: string) => setParams({ search: value === "" ? [] : [value] }), [setParams]);

  if (hasFailed) return <LoadFailedState title="Flights could not be retrieved." onRetry={retry} />;

  const columns: DataTableColumn<Flight>[] = [
    {
      key: "flight",
      weight: 172,
      placeholder: "tile",
      isFilter: true,
      header: (
        <TextColumnFilter
          label="Flight"
          placeholder="Number, airline"
          value={query.search}
          onChange={search}
          delayMs={SEARCH_DELAY_MS}
        />
      ),
      cell: (flight) => <FlightCell flight={flight} links={operationsLinks} />,
    },
    {
      key: "date",
      weight: 116,
      isFilter: true,
      header: (
        <DateColumnFilter
          label="Date"
          hint="Scheduled off-block, UTC"
          range={query.scheduled}
          onChange={({ from, to }) =>
            setParams({ scheduledFrom: from === null ? [] : [from], scheduledTo: to === null ? [] : [to] })
          }
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-200 pt-3 dark:border-gray-800">
            <span aria-hidden={true}>Group by day</span>
            <SettingSwitch
              label="Group by day"
              checked={query.isGrouped}
              sizing="sm"
              onChange={(isGrouped) => setParams({ grouping: isGrouped ? [] : ["off"] })}
            />
          </div>
        </DateColumnFilter>
      ),
      cell: (flight) => <FlightDateCell flight={flight} isUnderItsDay={query.isGrouped} />,
    },
    {
      key: "from",
      weight: 180,
      placeholder: "ends",
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="From"
          restingValue="Any airport"
          searchPlaceholder="City, name or code"
          options={airports}
          values={query.departure}
          onChange={(departure) => setParams({ departure })}
        />
      ),
      cell: (flight) => <FlightEndCell flight={flight} end="departure" links={operationsLinks} />,
    },
    {
      key: "block",
      weight: 108,
      placeholder: "bar",
      isWideOnly: true,
      header: <ColumnHeading label="Block" />,
      cell: (flight) => <FlightBlockCell flight={flight} />,
    },
    {
      key: "to",
      weight: 180,
      placeholder: "ends",
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="To"
          restingValue="Any airport"
          searchPlaceholder="City, name or code"
          options={airports}
          values={query.arrival}
          onChange={(arrival) => setParams({ arrival })}
        />
      ),
      cell: (flight) => <FlightEndCell flight={flight} end="arrival" links={operationsLinks} />,
    },
    {
      key: "captain",
      weight: 162,
      placeholder: "face",
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Captain"
          restingValue="Any captain"
          searchPlaceholder="Name, licence ID or email"
          options={captains.options}
          values={query.captain}
          onChange={(captain) => setParams({ captain })}
          onSearch={captains.search}
          emptyMessage={captains.emptyMessage}
        />
      ),
      cell: (flight) => <FlightCaptainCell flight={flight} />,
    },
    {
      key: "status",
      weight: 210,
      placeholder: "status",
      isFilter: true,
      header: (
        <GroupedChoiceColumnFilter
          label="Status"
          restingValue="Any status"
          groups={statusGroups}
          values={query.status}
          onChange={(status) => setParams({ status })}
        />
      ),
      cell: (flight) => <FlightStateCell flight={flight} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={result === null || page > lastPage ? null : flights}
      rowKey={({ id }) => id}
      rowHref={operationsLinks.flight}
      rowLabel={rowLabelOf}
      stackedRow={(flight) => <StackedFlight flight={flight} links={operationsLinks} isUnderItsDay={query.isGrouped} />}
      groupOf={query.isGrouped ? dayOf : null}
      noun={NOUN}
      emptyRow={FLIGHT_EMPTY_ROWS[phase]}
      total={total}
      matching={matching}
      activeFilterCount={activeFilterCount}
      isLoading={isLoading}
      onClearFilters={() => setParams(Object.fromEntries(FILTER_PARAMS.map((name) => [name, []])))}
      order={query.order}
      onOrderChange={(order) => setParams({ order: order === "oldest" ? ["oldest"] : [] })}
      page={page}
      pageSize={FLIGHTS_PER_PAGE}
      onPageChange={setPage}
    />
  );
}
