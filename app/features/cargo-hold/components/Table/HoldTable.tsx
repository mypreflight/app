import React, { useMemo } from "react";
import { Link } from "react-router";
import type { Airframe } from "~/features/airframe/model/airframe.model";
import {
  compartmentsOf,
  defaultVariantOf,
  positionCountOf,
  volumeOf,
} from "~/features/cargo-hold/model/calculation/cargoHold.calculation";
import { decksOf, HOLD_FILTERS } from "~/features/cargo-hold/model/calculation/holdTable.calculation";
import { type AircraftHoldLayout, HoldDeckName } from "~/features/cargo-hold/model/cargoHold.model";
import type { NamedHoldLayout } from "~/features/cargo-hold/model/namedHoldLayout.model";
import { ContainersIllustration } from "~/features/flight/components/FuelAndLoadsheet/ContainersIllustration";
import { toHuman } from "~/i18n/translate";
import { useFilteredRows } from "~/shared/hooks/useFilteredRows";
import { ChoiceColumnFilter } from "~/shared/ui/DataTable/ChoiceColumnFilter";
import { ColumnHeading } from "~/shared/ui/DataTable/ColumnHeading";
import { DataTable } from "~/shared/ui/DataTable/DataTable";
import type { DataTableColumn, EmptyRow, FilterOption } from "~/shared/ui/DataTable/dataTable.model";
import { TextColumnFilter } from "~/shared/ui/DataTable/TextColumnFilter";

const PAGE_SIZE = 25;
const NOUN = { one: "type", many: "types" };
const EMPTY_ROW: EmptyRow = {
  illustration: <ContainersIllustration />,
  title: "The catalogue is empty",
  text: "No aircraft type has a hold configuration yet.",
};

const DECK_OPTIONS: FilterOption[] = Object.values(HoldDeckName).map((deck) => ({
  value: deck,
  label: toHuman.cargoHold.deck(deck),
}));

const NO_LAYOUTS: AircraftHoldLayout[] = [];

type Props = {
  layouts: AircraftHoldLayout[] | null;
  airframes: Airframe[];
};

function pathOf({ type }: NamedHoldLayout): string {
  return `/cargo-holds/${type}`;
}

function volumeLabel(layout: AircraftHoldLayout): string {
  const variant = defaultVariantOf(layout);

  return variant === null ? "–" : `${(Math.round(volumeOf(variant) * 10) / 10).toLocaleString("en-US")} m³`;
}

export function HoldTable({ layouts: loaded, airframes }: Props) {
  const layouts = loaded ?? NO_LAYOUTS;
  const named = useMemo(() => {
    const names = new Map(airframes.map(({ type, name }) => [type, name]));

    return layouts.map((layout) => ({ ...layout, name: names.get(layout.type) ?? null }));
  }, [layouts, airframes]);
  const table = useFilteredRows(named, HOLD_FILTERS, PAGE_SIZE);

  const typeOf = (layout: NamedHoldLayout) => (
    <span className="block min-w-0">
      <Link
        to={pathOf(layout)}
        viewTransition
        className="relative z-10 block truncate font-mono text-base/5 font-bold text-gray-900 transition-colors hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
      >
        {layout.type}
      </Link>
      <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">{layout.name}</span>
    </span>
  );

  const variantsOf = ({ variants }: NamedHoldLayout) => (
    <span className="block min-w-0">
      <span className="block text-gray-900 dark:text-white">
        {variants.length} {variants.length === 1 ? "variant" : "variants"}
      </span>
      <span className="block truncate font-mono text-xs/4 text-gray-500 dark:text-gray-400">
        {variants.map(({ id }) => id).join(", ")}
      </span>
    </span>
  );

  const deckNamesOf = (layout: NamedHoldLayout) => (
    <span className="text-gray-900 dark:text-white">
      {decksOf(layout)
        .map((deck) => toHuman.cargoHold.deck(deck))
        .join(" + ") || "–"}
    </span>
  );

  const roomOf = (layout: NamedHoldLayout) => {
    const variant = defaultVariantOf(layout);
    const compartments = variant === null ? 0 : compartmentsOf(variant).length;

    return (
      <span className="block tabular-nums text-gray-900 dark:text-white">
        <span className="block">
          <span className="font-mono">{variant === null ? 0 : positionCountOf(variant)}</span> positions
        </span>
        <span className="block text-xs/4 text-gray-500 dark:text-gray-400">
          in {compartments} {compartments === 1 ? "compartment" : "compartments"}
        </span>
      </span>
    );
  };

  const volumeCell = (layout: NamedHoldLayout) => (
    <span className="font-mono tabular-nums text-gray-900 dark:text-white">{volumeLabel(layout)}</span>
  );

  const columns: DataTableColumn<NamedHoldLayout>[] = [
    {
      key: "type",
      weight: 220,
      isFilter: true,
      header: (
        <TextColumnFilter
          label="Type"
          placeholder="ICAO type or name"
          value={table.params.get("type") ?? ""}
          onChange={(value) => table.choose("type", value === "" ? [] : [value])}
        />
      ),
      cell: typeOf,
    },
    {
      key: "variants",
      weight: 300,
      isFilter: true,
      header: (
        <TextColumnFilter
          label="Variants"
          placeholder="Variant name"
          value={table.params.get("variant") ?? ""}
          onChange={(value) => table.choose("variant", value === "" ? [] : [value])}
        />
      ),
      cell: variantsOf,
    },
    {
      key: "decks",
      weight: 200,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Decks"
          restingValue="Any deck"
          options={DECK_OPTIONS}
          values={table.valuesOf("deck")}
          onChange={(values) => table.choose("deck", values)}
        />
      ),
      cell: deckNamesOf,
    },
    { key: "positions", weight: 170, header: <ColumnHeading label="Positions" />, cell: roomOf },
    { key: "volume", weight: 120, header: <ColumnHeading label="Volume" />, cell: volumeCell },
  ];

  return (
    <DataTable
      columns={columns}
      rows={loaded === null ? null : table.rows}
      rowKey={({ type }) => type}
      rowHref={pathOf}
      rowLabel={({ type }) => type}
      stackedRow={(layout) => (
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          {typeOf(layout)}
          {deckNamesOf(layout)}
          {roomOf(layout)}
          {volumeCell(layout)}
          <div className="col-span-2">{variantsOf(layout)}</div>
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
