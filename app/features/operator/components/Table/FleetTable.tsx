import { Button } from "flowbite-react";
import React, { useMemo } from "react";
import { HiPlus } from "react-icons/hi";
import { Link } from "react-router";
import type { Aircraft } from "~/features/aircraft";
import { UnconfirmedAircraftBadge } from "~/features/aircraft/components/Aircraft/UnconfirmedAircraftBadge";
import { AircraftState } from "~/features/aircraft/model/aircraft.model";
import { CabinFit } from "~/features/aircraft/model/cabinFit.model";
import {
  aircraftToneOf,
  byTypeAndRegistration,
  cabinFitOf,
  FLEET_FILTERS,
} from "~/features/aircraft/model/calculation/fleetTable.calculation";
import { AirportOutlineAvatar } from "~/features/airport/components/Airport/AirportOutlineAvatar";
import { OperatorFin } from "~/features/operator/components/OperatorFin";
import { EmptyHangarIllustration } from "~/features/operator/components/Table/EmptyHangarIllustration";
import type { Operator } from "~/features/operator/model/operator.model";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import { toHuman } from "~/i18n/translate";
import { useFilteredRows } from "~/shared/hooks/useFilteredRows";
import { ChoiceColumnFilter } from "~/shared/ui/DataTable/ChoiceColumnFilter";
import { ColumnHeading } from "~/shared/ui/DataTable/ColumnHeading";
import { DataTable } from "~/shared/ui/DataTable/DataTable";
import type { DataTableColumn, EmptyRow, FilterOption } from "~/shared/ui/DataTable/dataTable.model";
import { StatusDot } from "~/shared/ui/DataTable/StatusDot";
import { TextColumnFilter } from "~/shared/ui/DataTable/TextColumnFilter";

const PAGE_SIZE = 25;
const NOUN = { one: "aircraft", many: "aircraft" };

const STATE_OPTIONS: FilterOption[] = Object.values(AircraftState).map((state) => ({
  value: state,
  label: toHuman.aircraft.state(state),
  lead: <StatusDot tone={aircraftToneOf(state)} />,
}));

const CABIN_OPTIONS: FilterOption[] = [
  { value: CabinFit.Fits, label: "Fits the type", lead: <StatusDot tone="green" /> },
  { value: CabinFit.OtherType, label: "Drawn for another type", lead: <StatusDot tone="amber" /> },
  { value: CabinFit.None, label: "No layout", lead: <StatusDot tone="hollow" /> },
];

const EMPTY_ROW: EmptyRow = {
  illustration: <EmptyHangarIllustration />,
  title: "No aircraft in this fleet",
  text: "Add an aircraft before you plan a flight for this operator.",
};

type Props = {
  operator: Operator;
  aircraft: Aircraft[];
};

function typeOptionsOf(aircraft: Aircraft[]): FilterOption[] {
  const names = new Map(aircraft.map(({ airframe }) => [airframe.type, airframe.name]));

  return [...names]
    .map(([type, name]) => ({ value: type, label: name, shortLabel: type, detail: type }))
    .sort((left, right) => left.detail.localeCompare(right.detail));
}

function airportOptionsOf(aircraft: Aircraft[]): FilterOption[] {
  const airports = new Map(
    aircraft.flatMap(({ lastAirport }) => (lastAirport === null ? [] : [[lastAirport.id, lastAirport]])),
  );

  return [...airports.values()]
    .map(({ id, iataCode, name, city }) => ({
      value: id,
      label: `${iataCode} ${city.name}`,
      shortLabel: iataCode,
      detail: name,
      lead: <AirportOutlineAvatar airportId={id} />,
    }))
    .sort((left, right) => left.label.localeCompare(right.label));
}

export function FleetTable({ operator, aircraft }: Props) {
  const sorted = useMemo(() => aircraft.toSorted(byTypeAndRegistration), [aircraft]);
  const types = useMemo(() => typeOptionsOf(aircraft), [aircraft]);
  const airports = useMemo(() => airportOptionsOf(aircraft), [aircraft]);
  const table = useFilteredRows(sorted, FLEET_FILTERS, PAGE_SIZE);
  const pathOf = ({ id }: Aircraft) => `/operators/${operator.id}/aircraft/${id}`;

  const identityOf = (each: Aircraft) => (
    <span className="flex min-w-0 items-center gap-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center">
        <OperatorFin operator={operator} />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <Link
            to={pathOf(each)}
            viewTransition
            className="relative z-10 truncate font-mono text-base/5 font-bold text-gray-900 transition-colors hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
          >
            {each.registration}
          </Link>
          <UnconfirmedAircraftBadge aircraft={each} />
        </span>
        <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">{each.livery}</span>
      </span>
    </span>
  );

  const typeOf = ({ airframe }: Aircraft) => (
    <span className="block min-w-0">
      <span className="block font-mono text-gray-900 dark:text-white">{airframe.type}</span>
      <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">{airframe.name}</span>
    </span>
  );

  const stateOf = ({ currentState }: Aircraft) => (
    <span className="flex items-center gap-2 text-gray-900 dark:text-white">
      <StatusDot tone={aircraftToneOf(currentState)} />
      {toHuman.aircraft.state(currentState)}
    </span>
  );

  const placeOf = ({ lastAirport, lastParkingPosition }: Aircraft) => {
    if (lastAirport === null) return <span className="text-gray-500 dark:text-gray-400">No flight yet</span>;

    return (
      <span className="block min-w-0">
        <span className="block font-mono text-base/5 font-bold text-gray-900 dark:text-white">
          {lastAirport.iataCode}
        </span>
        <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">
          {lastParkingPosition === null ? "Stand not known" : `Stand ${standName(lastParkingPosition.name)}`}
        </span>
      </span>
    );
  };

  const cabinOf = (each: Aircraft) => {
    if (each.cabinLayout === null) return <span className="text-gray-500 dark:text-gray-400">No layout</span>;

    return (
      <span className="block min-w-0">
        <span className="block truncate font-mono text-gray-900 dark:text-white">{each.cabinLayout.id}</span>
        {cabinFitOf(each) === CabinFit.OtherType && (
          <span className="block truncate text-xs/4 font-semibold text-amber-700 dark:text-amber-400">
            Drawn for another type
          </span>
        )}
      </span>
    );
  };

  const columns: DataTableColumn<Aircraft>[] = [
    {
      key: "aircraft",
      weight: 270,
      isFilter: true,
      header: (
        <TextColumnFilter
          label="Aircraft"
          placeholder="Registration, livery, SELCAL"
          value={table.params.get("search") ?? ""}
          onChange={(value) => table.choose("search", value === "" ? [] : [value])}
        />
      ),
      cell: identityOf,
    },
    {
      key: "type",
      weight: 180,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Type"
          restingValue="Any type"
          options={types}
          values={table.valuesOf("type")}
          onChange={(values) => table.choose("type", values)}
        />
      ),
      cell: typeOf,
    },
    {
      key: "state",
      weight: 150,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="State"
          restingValue="Any state"
          options={STATE_OPTIONS}
          values={table.valuesOf("state")}
          onChange={(values) => table.choose("state", values)}
        />
      ),
      cell: stateOf,
    },
    {
      key: "airport",
      weight: 180,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Last at"
          restingValue="Any airport"
          searchPlaceholder="City, name or code"
          options={airports}
          values={table.valuesOf("airport")}
          onChange={(values) => table.choose("airport", values)}
        />
      ),
      cell: placeOf,
    },
    {
      key: "selcal",
      weight: 114,
      isWideOnly: true,
      header: <ColumnHeading label="SELCAL" />,
      cell: ({ selcal }) => <span className="font-mono text-gray-900 dark:text-white">{selcal || "–"}</span>,
    },
    {
      key: "cabin",
      weight: 220,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Cabin layout"
          restingValue="Any layout"
          options={CABIN_OPTIONS}
          values={table.valuesOf("cabin")}
          onChange={(values) => table.choose("cabin", values)}
        />
      ),
      cell: cabinOf,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={table.rows}
      rowKey={({ id }) => id}
      rowHref={pathOf}
      rowLabel={({ registration, airframe }) => `${registration}, ${airframe.name}`}
      stackedRow={(each) => (
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div className="col-span-2">{identityOf(each)}</div>
          {typeOf(each)}
          {stateOf(each)}
          {placeOf(each)}
          {cabinOf(each)}
        </div>
      )}
      groupOf={null}
      noun={NOUN}
      emptyRow={EMPTY_ROW}
      total={aircraft.length}
      matching={table.matching}
      activeFilterCount={table.activeFilterCount}
      isLoading={false}
      onClearFilters={() => table.clearFilters()}
      action={
        <Button
          as={Link}
          to={`/operators/${operator.id}/aircraft/add`}
          color="indigo"
          size="xs"
          className="space-x-1.5"
        >
          <HiPlus aria-hidden={true} />
          <span>Add aircraft</span>
        </Button>
      }
      page={table.page}
      pageSize={PAGE_SIZE}
      onPageChange={table.setPage}
    />
  );
}
