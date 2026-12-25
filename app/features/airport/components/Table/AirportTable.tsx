import { Button } from "flowbite-react";
import React, { useMemo } from "react";
import { ControlTowerIllustration } from "~/features/airport/components/Airport/ControlTowerIllustration";
import { DATA_QUALITY_ICON, DATA_QUALITY_TONE } from "~/features/airport/components/Airport/dataQuality";
import { AirportImportCell } from "~/features/airport/components/Table/AirportImportCell";
import { AirportNameCell } from "~/features/airport/components/Table/AirportNameCell";
import { AirportPlaceCell } from "~/features/airport/components/Table/AirportPlaceCell";
import { AirportQualityCell } from "~/features/airport/components/Table/AirportQualityCell";
import { IMPORT_LOOKS } from "~/features/airport/components/Table/airportImport";
import { DataQuality, type ListedAirport } from "~/features/airport/model/airport.model";
import {
  AIRPORT_FILTERS,
  isOnlyTheBacklog,
  qualityParam,
  searchChanges,
} from "~/features/airport/model/calculation/airportTable.calculation";
import { OsmImportState } from "~/features/airport/model/osmImport.model";
import { toHuman } from "~/i18n/translate";
import { useFilteredRows } from "~/shared/hooks/useFilteredRows";
import { ChoiceColumnFilter } from "~/shared/ui/DataTable/ChoiceColumnFilter";
import { ColumnHeading } from "~/shared/ui/DataTable/ColumnHeading";
import { DataTable } from "~/shared/ui/DataTable/DataTable";
import type { DataTableColumn, EmptyRow, FilterOption } from "~/shared/ui/DataTable/dataTable.model";
import { StatusDot } from "~/shared/ui/DataTable/StatusDot";
import { TextColumnFilter } from "~/shared/ui/DataTable/TextColumnFilter";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";

const PAGE_SIZE = 25;
const NOUN = { one: "airport", many: "airports" };

const IMPORT_OPTIONS: FilterOption[] = [
  OsmImportState.Settled,
  OsmImportState.Importing,
  OsmImportState.Retrying,
  OsmImportState.Failed,
].map((state) => ({
  value: state,
  label: IMPORT_LOOKS[state].label,
  lead: <StatusDot tone={IMPORT_LOOKS[state].tone} />,
}));

const EMPTY_ROW: EmptyRow = {
  illustration: <ControlTowerIllustration />,
  title: "No airports",
  text: "Create the first one to plan flights to and from it.",
};
const BACKLOG_DONE_ROW: EmptyRow = {
  illustration: <ControlTowerIllustration />,
  title: "Every airport is enriched",
  text: "Clear the filter to see them all.",
};
const NO_AIRPORTS: ListedAirport[] = [];

type Props = {
  airports: ListedAirport[] | null;
  isLoading: boolean;
  onEnrich: (airport: ListedAirport) => void;
};

function countryOptionsOf(airports: ListedAirport[]): FilterOption[] {
  const names = new Map(airports.map(({ country }) => [country.code, country.name]));

  return [...names]
    .map(([code, name]) => ({ value: code, label: name, lead: <CountryFlag code={code} name={name} /> }))
    .sort((left, right) => left.label.localeCompare(right.label));
}

function qualityOptionsOf(airports: ListedAirport[]): FilterOption[] {
  return [DataQuality.Flagship, DataQuality.High, DataQuality.Low].map((quality) => {
    const Icon = DATA_QUALITY_ICON[quality];
    const count = airports.filter(({ dataQuality }) => dataQuality === quality).length;

    return {
      value: quality,
      label: toHuman.airport.dataQuality(quality),
      detail: `${count.toLocaleString("en-US")} ${count === 1 ? NOUN.one : NOUN.many}`,
      lead: <Icon aria-hidden={true} className={`size-4 ${DATA_QUALITY_TONE[quality]}`} />,
    };
  });
}

export function AirportTable({ airports: loaded, isLoading, onEnrich }: Props) {
  const airports = loaded ?? NO_AIRPORTS;
  const sorted = useMemo(() => airports.toSorted((left, right) => left.name.localeCompare(right.name)), [airports]);
  const countries = useMemo(() => countryOptionsOf(airports), [airports]);
  const qualities = useMemo(() => qualityOptionsOf(airports), [airports]);
  const table = useFilteredRows(sorted, AIRPORT_FILTERS, PAGE_SIZE);

  const isBacklogDone =
    table.matching === 0 && table.activeFilterCount === 1 && isOnlyTheBacklog(table.valuesOf("quality"));

  const enrich = (airport: ListedAirport) => (
    <Button
      color="light"
      size="xs"
      className="relative z-10 w-fit"
      aria-label={`Enrich ${airport.iataCode}`}
      onClick={() => onEnrich(airport)}
    >
      Enrich
    </Button>
  );

  const columns: DataTableColumn<ListedAirport>[] = [
    {
      key: "airport",
      weight: 370,
      isFilter: true,
      header: (
        <TextColumnFilter
          label="Airport"
          placeholder="Name, city, IATA or ICAO"
          value={table.params.get("search") ?? ""}
          onChange={(search) => table.setParams(searchChanges(search, table.params.get("search") ?? ""))}
        />
      ),
      cell: (airport) => <AirportNameCell airport={airport} />,
    },
    {
      key: "country",
      weight: 230,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Country"
          restingValue="Any country"
          searchPlaceholder="Country"
          options={countries}
          values={table.valuesOf("country")}
          onChange={(values) => table.choose("country", values)}
        />
      ),
      cell: (airport) => <AirportPlaceCell airport={airport} />,
    },
    {
      key: "quality",
      weight: 170,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Data quality"
          restingValue="Any quality"
          options={qualities}
          values={table.valuesOf("quality")}
          onChange={(values) => table.choose("quality", qualityParam(values))}
        />
      ),
      cell: ({ dataQuality }) => <AirportQualityCell quality={dataQuality} />,
    },
    {
      key: "import",
      weight: 244,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Import"
          restingValue="Any state"
          options={IMPORT_OPTIONS}
          values={table.valuesOf("import")}
          onChange={(values) => table.choose("import", values)}
        />
      ),
      cell: (airport) => <AirportImportCell airport={airport} />,
    },
    {
      key: "actions",
      weight: 110,
      header: <ColumnHeading label="Actions" isHidden={true} />,
      cell: (airport) => <span className="flex justify-end">{enrich(airport)}</span>,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={loaded === null ? null : table.rows}
      rowKey={({ id }) => id}
      rowHref={({ id }) => `/airports/${id}`}
      rowLabel={({ iataCode, name }) => `${iataCode}, ${name}`}
      stackedRow={(airport) => (
        <div className="grid grid-cols-2 items-center gap-x-4 gap-y-3 text-sm">
          <div className="col-span-2 flex items-center justify-between gap-3">
            <AirportNameCell airport={airport} />
            {enrich(airport)}
          </div>
          <AirportPlaceCell airport={airport} />
          <AirportQualityCell quality={airport.dataQuality} />
          {(airport.awaitsOsmUpdate || airport.osmUpdateFailure !== null) && (
            <div className="col-span-2">
              <AirportImportCell airport={airport} />
            </div>
          )}
        </div>
      )}
      groupOf={null}
      noun={NOUN}
      emptyRow={EMPTY_ROW}
      noMatchRow={isBacklogDone ? BACKLOG_DONE_ROW : undefined}
      total={airports.length}
      matching={table.matching}
      activeFilterCount={table.activeFilterCount}
      isLoading={isLoading}
      onClearFilters={() => table.clearFilters({ quality: qualityParam([]) })}
      page={table.page}
      pageSize={PAGE_SIZE}
      onPageChange={table.setPage}
    />
  );
}
