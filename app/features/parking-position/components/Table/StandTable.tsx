import { Button } from "flowbite-react";
import React, { useMemo } from "react";
import { HiPlus } from "react-icons/hi";
import { LuCopy, LuPencil, LuTrash2 } from "react-icons/lu";
import { Link } from "react-router";
import type { Airport } from "~/features/airport/model/airport.model";
import { hasOutline } from "~/features/airport/model/calculation/outline.calculation";
import { fitOutline } from "~/features/airport/model/calculation/outlineFit.calculation";
import { EmptyStandIllustration } from "~/features/parking-position/components/Table/EmptyStandIllustration";
import { EQUIPMENT_LABELS, StandEquipmentCell } from "~/features/parking-position/components/Table/StandEquipmentCell";
import { LOCATOR_HEIGHT, LOCATOR_WIDTH, StandLocator } from "~/features/parking-position/components/Table/StandLocator";
import { positionText } from "~/features/parking-position/model/calculation/standFacts.calculation";
import { byStandName, STAND_FILTERS } from "~/features/parking-position/model/calculation/standTable.calculation";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import { GateLocation, type ParkingPosition } from "~/features/parking-position/model/parkingPosition.model";
import { StandEquipment } from "~/features/parking-position/model/standTable.model";
import type { Terminal } from "~/features/terminal";
import { useFilteredRows } from "~/shared/hooks/useFilteredRows";
import { RowActionButton, RowActionLink } from "~/shared/ui/Button/RowAction";
import { ChoiceColumnFilter } from "~/shared/ui/DataTable/ChoiceColumnFilter";
import { ColumnHeading } from "~/shared/ui/DataTable/ColumnHeading";
import { DataTable } from "~/shared/ui/DataTable/DataTable";
import type { DataTableColumn, EmptyRow, FilterOption } from "~/shared/ui/DataTable/dataTable.model";
import { TextColumnFilter } from "~/shared/ui/DataTable/TextColumnFilter";

const PAGE_SIZE = 25;
const NOUN = { one: "stand", many: "stands" };

const POSITION_LABELS: Record<GateLocation, string> = {
  [GateLocation.Gate]: "At the gate",
  [GateLocation.Remote]: "Remote",
};

const POSITION_OPTIONS: FilterOption[] = [GateLocation.Gate, GateLocation.Remote].map((value) => ({
  value,
  label: POSITION_LABELS[value],
}));

const FULL_EQUIPMENT_NAMES: Partial<Record<StandEquipment, string>> = {
  [StandEquipment.Bridge]: "Air bridge",
  [StandEquipment.Gpu]: "Ground power (GPU)",
  [StandEquipment.Pca]: "Conditioned air (PCA)",
  [StandEquipment.Deicing]: "De-icing",
};

const EQUIPMENT_OPTIONS: FilterOption[] = Object.values(StandEquipment).map((value) => ({
  value,
  label: FULL_EQUIPMENT_NAMES[value] ?? EQUIPMENT_LABELS[value],
  shortLabel: EQUIPMENT_LABELS[value],
}));

const EMPTY_ROW: EmptyRow = {
  illustration: <EmptyStandIllustration />,
  title: "No parking stands",
  text: "Add a stand to choose it for a flight at this airport.",
};

type Props = {
  airport: Pick<Airport, "id" | "shape">;
  stands: ParkingPosition[];
  terminals: Terminal[];
  onRemove: (stand: ParkingPosition) => void;
};

export function StandTable({ airport, stands, terminals, onRemove }: Props) {
  const sorted = useMemo(() => stands.toSorted(byStandName), [stands]);
  const terminalsById = useMemo(() => new Map(terminals.map((terminal) => [terminal.id, terminal])), [terminals]);
  const outline = useMemo(
    () => (hasOutline(airport.shape) ? fitOutline(airport.shape, LOCATOR_WIDTH, LOCATOR_HEIGHT, 2) : null),
    [airport.shape],
  );
  const table = useFilteredRows(sorted, STAND_FILTERS, PAGE_SIZE);
  const search = table.params.toString();
  const listPath = `/airports/${airport.id}/parking-positions`;
  const editPathOf = ({ id }: ParkingPosition) => `${listPath}/${id}/edit${search === "" ? "" : `?${search}`}`;

  const copyPathOf = ({ id }: ParkingPosition) => {
    const params = new URLSearchParams(table.params);
    params.set("duplicateFrom", id);

    return `${listPath}/new?${params.toString()}`;
  };

  const needsTerminalRow: EmptyRow = {
    illustration: <EmptyStandIllustration />,
    title: "No terminals to add stands to",
    text: "Every stand belongs to a terminal, so add a terminal first.",
    action: (
      <Button as={Link} to={`/airports/${airport.id}/terminals`} viewTransition color="light" size="xs">
        Open Terminals
      </Button>
    ),
  };

  const terminalOptions = terminals
    .filter(({ id }) => stands.some(({ terminalId }) => terminalId === id))
    .map(({ id, fullName, shortName }) => ({ value: id, label: fullName, detail: shortName }))
    .sort((left, right) => left.label.localeCompare(right.label, "en", { numeric: true }));

  const nameOf = (stand: ParkingPosition) => (
    <span className="flex min-w-0 items-center gap-3">
      <StandLocator outline={outline} at={stand.coordinates} />
      <Link
        to={editPathOf(stand)}
        viewTransition
        className="relative z-10 truncate font-mono text-base font-bold text-gray-900 transition-colors hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
      >
        {standName(stand.name)}
      </Link>
    </span>
  );

  const terminalOf = ({ terminalId }: ParkingPosition) => {
    const terminal = terminalsById.get(terminalId);
    if (terminal === undefined) return <span className="text-gray-500 dark:text-gray-400">No terminal</span>;

    return (
      <span className="block min-w-0">
        <span className="block truncate text-gray-900 dark:text-white">{terminal.fullName}</span>
        <span className="block truncate font-mono text-xs/4 text-gray-500 dark:text-gray-400">
          {terminal.shortName}
        </span>
      </span>
    );
  };

  const positionOf = ({ location, type }: ParkingPosition) => (
    <span className="block min-w-0">
      <span className="block truncate text-gray-900 dark:text-white">{POSITION_LABELS[location]}</span>
      <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">{positionText[type]}</span>
    </span>
  );

  const actionsOf = (stand: ParkingPosition) => {
    const name = standName(stand.name);

    return (
      <span className="relative z-10 flex shrink-0 justify-end">
        <RowActionLink to={copyPathOf(stand)} icon={LuCopy} label={`Duplicate parking stand ${name}`} />
        <RowActionLink to={editPathOf(stand)} icon={LuPencil} label={`Edit parking stand ${name}`} />
        <RowActionButton
          onClick={() => onRemove(stand)}
          icon={LuTrash2}
          label={`Remove parking stand ${name}`}
          tone="danger"
        />
      </span>
    );
  };

  const columns: DataTableColumn<ParkingPosition>[] = [
    {
      key: "stand",
      weight: 190,
      isFilter: true,
      header: (
        <TextColumnFilter
          label="Stand"
          placeholder="Stand name"
          value={table.params.get("search") ?? ""}
          onChange={(value) => table.choose("search", value === "" ? [] : [value])}
        />
      ),
      cell: nameOf,
    },
    {
      key: "terminal",
      weight: 214,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Terminal"
          restingValue="Any terminal"
          searchPlaceholder="Terminal"
          options={terminalOptions}
          values={table.valuesOf("terminal")}
          onChange={(values) => table.choose("terminal", values)}
        />
      ),
      cell: terminalOf,
    },
    {
      key: "position",
      weight: 150,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Position"
          restingValue="Gate, remote"
          options={POSITION_OPTIONS}
          values={table.valuesOf("position")}
          onChange={(values) => table.choose("position", values)}
        />
      ),
      cell: positionOf,
    },
    {
      key: "equipment",
      weight: 340,
      isFilter: true,
      header: (
        <ChoiceColumnFilter
          label="Equipment"
          restingValue="Any equipment"
          hint="All of these"
          options={EQUIPMENT_OPTIONS}
          values={table.valuesOf("equipment")}
          onChange={(values) => table.choose("equipment", values)}
        />
      ),
      cell: (stand) => <StandEquipmentCell stand={stand} />,
    },
    {
      key: "span",
      weight: 100,
      isWideOnly: true,
      header: <ColumnHeading label="Max span" />,
      cell: ({ maxWingspan }) => (
        <span className="font-mono text-gray-900 dark:text-white">
          {maxWingspan === null ? "–" : `${maxWingspan} m`}
        </span>
      ),
    },
    {
      key: "actions",
      weight: 124,
      header: <ColumnHeading label="Actions" isHidden={true} />,
      cell: actionsOf,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={table.rows}
      rowKey={({ id }) => id}
      rowHref={editPathOf}
      rowLabel={({ name }) => `Edit parking stand ${standName(name)}`}
      stackedRow={(stand) => (
        <div className="grid grid-cols-2 items-center gap-x-4 gap-y-3 text-sm">
          <div className="col-span-2 flex items-center justify-between gap-3">
            {nameOf(stand)}
            {actionsOf(stand)}
          </div>
          {terminalOf(stand)}
          {positionOf(stand)}
          <div className="col-span-2">
            <StandEquipmentCell stand={stand} />
          </div>
          {stand.maxWingspan !== null && (
            <span className="col-span-2 text-xs/4 text-gray-500 dark:text-gray-400">
              Wingspan up to <span className="font-mono">{stand.maxWingspan} m</span>
            </span>
          )}
        </div>
      )}
      groupOf={null}
      noun={NOUN}
      emptyRow={terminals.length > 0 ? EMPTY_ROW : needsTerminalRow}
      total={stands.length}
      matching={table.matching}
      activeFilterCount={table.activeFilterCount}
      isLoading={false}
      onClearFilters={() => table.clearFilters()}
      action={
        terminals.length > 0 && (
          <Button
            as={Link}
            to={`${listPath}/new${search === "" ? "" : `?${search}`}`}
            viewTransition
            color="indigo"
            size="xs"
            className="space-x-1.5"
          >
            <HiPlus aria-hidden={true} />
            <span>Add parking stand</span>
          </Button>
        )
      }
      page={table.page}
      pageSize={PAGE_SIZE}
      onPageChange={table.setPage}
    />
  );
}
