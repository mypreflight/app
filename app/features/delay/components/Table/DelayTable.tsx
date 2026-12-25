import React, { useMemo } from "react";
import { useAirportOptions } from "~/features/airport/hooks/useAirportOptions";
import { DelayMinutesCell } from "~/features/delay/components/Table/DelayMinutesCell";
import { DelayReportsCell } from "~/features/delay/components/Table/DelayReportsCell";
import { translateDelayReasonCode } from "~/features/delay/i18n";
import { byOffBlock, DELAY_FILTERS, reportsToShow } from "~/features/delay/model/calculation/delayTable.calculation";
import type { DelayReview } from "~/features/delay/model/delayReview.model";
import { CrewAvatar } from "~/features/flight/components/Crew/CrewAvatar";
import { type FlightListLinks, operationsLinks } from "~/features/flight/components/List/FlightListLinks";
import { FlightCaptainCell } from "~/features/flight/components/Table/Cell/FlightCaptainCell";
import { FlightCell } from "~/features/flight/components/Table/Cell/FlightCell";
import { FlightDateCell } from "~/features/flight/components/Table/Cell/FlightDateCell";
import { FlightEndCell } from "~/features/flight/components/Table/Cell/FlightEndCell";
import type { Flight } from "~/features/flight/model/flight.model";
import { useFilteredRows } from "~/shared/hooks/useFilteredRows";
import { useTableParams } from "~/shared/hooks/useTableParams";
import { dayRangeOf } from "~/shared/lib/dayRange";
import { ChoiceColumnFilter } from "~/shared/ui/DataTable/ChoiceColumnFilter";
import { ColumnHeading } from "~/shared/ui/DataTable/ColumnHeading";
import { DataTable } from "~/shared/ui/DataTable/DataTable";
import { DateColumnFilter } from "~/shared/ui/DataTable/DateColumnFilter";
import type { DataTableColumn, EmptyRow, FilterOption, ListOrder } from "~/shared/ui/DataTable/dataTable.model";
import { TextColumnFilter } from "~/shared/ui/DataTable/TextColumnFilter";

const PAGE_SIZE = 25;
const NOUN = { one: "delay", many: "delays" };

const LINKS: FlightListLinks = { ...operationsLinks, flight: ({ id }) => `/flights/${id}/delays` };

const NO_REVIEWS: DelayReview[] = [];

type Props = {
  reviews: DelayReview[] | null;
  emptyRow: EmptyRow;
};

function captainOptionsOf(reviews: DelayReview[]): FilterOption[] {
  const captains = new Map(reviews.flatMap(({ flight: { pilot } }) => (pilot === null ? [] : [[pilot.id, pilot]])));

  return [...captains.values()]
    .map(({ id, name, pilotLicenseId }) => ({
      value: id,
      label: name,
      detail: pilotLicenseId ?? undefined,
      lead: <CrewAvatar name={name} size="sm" tone="flight-deck" />,
    }))
    .sort((left, right) => left.label.localeCompare(right.label));
}

function reasonOptionsOf(reviews: DelayReview[]): FilterOption[] {
  const codes = new Set(reviews.flatMap((review) => reportsToShow(review).map(({ reasonCode }) => reasonCode)));

  return [...codes]
    .map((code) => ({ value: code, label: translateDelayReasonCode(code), shortLabel: code }))
    .sort((left, right) => left.label.localeCompare(right.label));
}

export function DelayTable({ reviews: loaded, emptyRow }: Props) {
  const reviews = loaded ?? NO_REVIEWS;
  const { params } = useTableParams();
  const order: ListOrder = params.get("order") === "oldest" ? "oldest" : "newest";
  const sorted = useMemo(() => byOffBlock(reviews, order), [reviews, order]);
  const table = useFilteredRows(sorted, DELAY_FILTERS, PAGE_SIZE);
  const everyAirport = useAirportOptions();
  const captains = useMemo(() => captainOptionsOf(reviews), [reviews]);
  const reasons = useMemo(() => reasonOptionsOf(reviews), [reviews]);
  const airportsAt = (airportOf: (flight: Flight) => string) => {
    const served = new Set(reviews.map(({ flight }) => airportOf(flight)));

    return everyAirport.filter(({ value }) => served.has(value));
  };

  const columns: DataTableColumn<DelayReview>[] = [
    {
      key: "flight",
      weight: 172,
      placeholder: "tile",
      isFilter: true,
      header: (
        <TextColumnFilter
          label="Flight"
          placeholder="Number, airline"
          value={table.params.get("search") ?? ""}
          onChange={(value) => table.choose("search", value === "" ? [] : [value])}
        />
      ),
      cell: ({ flight }) => <FlightCell flight={flight} links={LINKS} />,
    },
    {
      key: "date",
      weight: 120,
      isFilter: true,
      header: (
        <DateColumnFilter
          label="Date"
          hint="Scheduled off-block, UTC"
          range={dayRangeOf(table.params.get("from"), table.params.get("to"))}
          onChange={({ from, to }) =>
            table.setParams({ from: from === null ? [] : [from], to: to === null ? [] : [to] })
          }
        />
      ),
      cell: ({ flight }) => <FlightDateCell flight={flight} isUnderItsDay={false} />,
    },
    {
      key: "departure",
      weight: 180,
      placeholder: "ends",
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="From"
          restingValue="Any airport"
          searchPlaceholder="City, name or code"
          options={airportsAt(({ departureAirport }) => departureAirport.id)}
          values={table.valuesOf("departure")}
          onChange={(values) => table.choose("departure", values)}
        />
      ),
      cell: ({ flight }) => <FlightEndCell flight={flight} end="departure" links={LINKS} />,
    },
    {
      key: "arrival",
      weight: 180,
      placeholder: "ends",
      isFilter: true,
      isWideOnly: true,
      header: (
        <ChoiceColumnFilter
          label="To"
          restingValue="Any airport"
          searchPlaceholder="City, name or code"
          options={airportsAt(({ destinationAirport }) => destinationAirport.id)}
          values={table.valuesOf("arrival")}
          onChange={(values) => table.choose("arrival", values)}
        />
      ),
      cell: ({ flight }) => <FlightEndCell flight={flight} end="arrival" links={LINKS} />,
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
          options={captains}
          values={table.valuesOf("captain")}
          onChange={(values) => table.choose("captain", values)}
        />
      ),
      cell: ({ flight }) => <FlightCaptainCell flight={flight} />,
    },
    {
      key: "delay",
      weight: 130,
      header: <ColumnHeading label="Delay" />,
      cell: ({ delayRequest }) => <DelayMinutesCell delayRequest={delayRequest} />,
    },
    {
      key: "reports",
      weight: 190,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Reports"
          restingValue="Any reason"
          options={reasons}
          values={table.valuesOf("reason")}
          onChange={(values) => table.choose("reason", values)}
        />
      ),
      cell: (review) => <DelayReportsCell review={review} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={loaded === null ? null : table.rows}
      rowKey={({ delayRequest }) => delayRequest.id}
      rowHref={({ flight }) => LINKS.flight(flight)}
      rowLabel={({ flight, delayRequest }) => `${flight.flightNumber}, ${delayRequest.totalDelayMinutes} minutes late`}
      stackedRow={(review) => (
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <FlightCell flight={review.flight} links={LINKS} />
          <FlightDateCell flight={review.flight} isUnderItsDay={false} />
          <FlightEndCell flight={review.flight} end="departure" links={LINKS} />
          <FlightEndCell flight={review.flight} end="arrival" links={LINKS} />
          <FlightCaptainCell flight={review.flight} />
          <DelayMinutesCell delayRequest={review.delayRequest} />
          <div className="col-span-2">
            <DelayReportsCell review={review} />
          </div>
        </div>
      )}
      groupOf={null}
      noun={NOUN}
      emptyRow={emptyRow}
      total={reviews.length}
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
