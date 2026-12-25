import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useMemo, useState } from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { useFilteredRows } from "~/shared/hooks/useFilteredRows";
import { dayRangeOf, isWithinDays } from "~/shared/lib/dayRange";
import { anyOfFilter, type TableFilter, textFilter } from "~/shared/lib/tableFilters";
import { ChoiceColumnFilter } from "~/shared/ui/DataTable/ChoiceColumnFilter";
import { ColumnHeading } from "~/shared/ui/DataTable/ColumnHeading";
import { DataTable } from "~/shared/ui/DataTable/DataTable";
import { DateColumnFilter } from "~/shared/ui/DataTable/DateColumnFilter";
import type { EmptyRow, ListOrder } from "~/shared/ui/DataTable/dataTable.model";
import { NoMatchIllustration } from "~/shared/ui/DataTable/NoMatchIllustration";
import { StatusDot } from "~/shared/ui/DataTable/StatusDot";
import { TextColumnFilter } from "~/shared/ui/DataTable/TextColumnFilter";
import { expectEmptyRow } from "../../support/emptyRow";
import { atWidth, expectPhonePageFits, onPhonePage } from "../../support/frames";

type Movement = {
  id: string;
  callsign: string;
  stand: string;
  day: string;
  isDeparture: boolean;
};

const MOVEMENTS: Movement[] = Array.from({ length: 23 }, (_, index) => ({
  id: `movement-${index}`,
  callsign: `DLH${100 + index}`,
  stand: `A${10 + index}`,
  day: `2026-12-${String(10 + Math.floor(index / 4)).padStart(2, "0")}`,
  isDeparture: index % 3 === 0,
}));

const FILTERS: TableFilter<Movement>[] = [
  textFilter("search", ({ callsign }) => [callsign]),
  {
    params: ["from", "to"],
    accepts: ({ day }, params) => isWithinDays(dayRangeOf(params.get("from"), params.get("to")), new Date(day)),
  },
  anyOfFilter("kind", ({ isDeparture }) => [isDeparture ? "departure" : "arrival"]),
];

const KINDS = [
  { value: "departure", label: "Departure", lead: <StatusDot tone="indigo" /> },
  { value: "arrival", label: "Arrival", lead: <StatusDot tone="green" /> },
];

const EMPTY_ROW: EmptyRow = {
  illustration: <NoMatchIllustration />,
  title: "No movements today",
  text: "A movement appears here when its stand is given out.",
};

type Props = {
  isGrouped: boolean;
  isLoading: boolean;
  movements: Movement[] | null;
};

const NONE: Movement[] = [];

function Movements({ isGrouped, isLoading, movements }: Props) {
  const [order, setOrder] = useState<ListOrder>("newest");
  const ordered = useMemo(() => {
    const known = movements ?? NONE;

    return order === "oldest" ? known : known.toReversed();
  }, [movements, order]);
  const table = useFilteredRows(ordered, FILTERS, 10);
  const kindOf = ({ isDeparture }: Movement) => (
    <span className="flex items-center gap-2">
      <StatusDot tone={isDeparture ? "indigo" : "green"} />
      {isDeparture ? "Departure" : "Arrival"}
    </span>
  );

  return (
    <DataTable
      columns={[
        {
          key: "callsign",
          weight: 200,
          isFilter: true,
          header: (
            <TextColumnFilter
              label="Callsign"
              placeholder="Callsign"
              value={table.params.get("search") ?? ""}
              onChange={(value) => table.choose("search", value === "" ? [] : [value])}
            />
          ),
          cell: ({ callsign }) => <span className="font-mono">{callsign}</span>,
        },
        {
          key: "day",
          weight: 160,
          isFilter: true,
          header: (
            <DateColumnFilter
              label="Date"
              hint="UTC"
              range={dayRangeOf(table.params.get("from"), table.params.get("to"))}
              onChange={({ from, to }) =>
                table.setParams({ from: from === null ? [] : [from], to: to === null ? [] : [to] })
              }
            />
          ),
          cell: ({ day }) => <span className="font-mono">{day}</span>,
        },
        {
          key: "stand",
          weight: 100,
          isWideOnly: true,
          header: <ColumnHeading label="Stand" />,
          cell: ({ stand }) => <span className="font-mono">{stand}</span>,
        },
        {
          key: "kind",
          weight: 200,
          isFilter: true,
          header: (
            <ChoiceColumnFilter
              label="Kind"
              restingValue="Any kind"
              options={KINDS}
              values={table.valuesOf("kind")}
              onChange={(values) => table.choose("kind", values)}
            />
          ),
          cell: kindOf,
        },
      ]}
      rows={movements === null ? null : table.rows}
      rowKey={({ id }) => id}
      rowHref={({ id }) => `/${id}`}
      rowLabel={({ callsign }) => callsign}
      stackedRow={(movement) => (
        <div className="grid grid-cols-2 text-sm">
          <span className="font-mono">{movement.callsign}</span>
          {kindOf(movement)}
        </div>
      )}
      groupOf={isGrouped ? ({ day }) => ({ key: day, label: <span className="font-mono">{day}</span> }) : null}
      noun={{ one: "movement", many: "movements" }}
      emptyRow={EMPTY_ROW}
      total={ordered.length}
      matching={table.matching}
      activeFilterCount={table.activeFilterCount}
      isLoading={isLoading}
      onClearFilters={() => table.clearFilters()}
      order={order}
      onOrderChange={setOrder}
      page={table.page}
      pageSize={10}
      onPageChange={table.setPage}
    />
  );
}

const meta = {
  title: "Shared/Data table/Table",
  component: Movements,
  decorators: [atWidth(1124)],
  args: { isGrouped: false, isLoading: false, movements: MOVEMENTS },
  argTypes: {
    isGrouped: { description: "Puts rows of one day under a heading row." },
    isLoading: { description: "Dims the rows while the next page is on its way." },
    movements: { control: false, description: "The whole list, or null until it is first read." },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The table every Operations list is built on. Each column carries its own filter in its header, the count above says how many rows match, and filters, order and page live in the address, so a filtered list can be shared and survives a reload. Every cell links to the row's page. Under 880 px of its own width it lists its rows as stacked entries, with the filters behind one button.",
      },
    },
  },
} satisfies Meta<typeof Movements>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Paged: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("23 movements")).toBeVisible();
    await expect(canvas.getByText("1–10 of 23")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeDisabled();

    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));

    await expect(canvas.getByText("21–23 of 23")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled();
  },
};

export const FilteredByText: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByPlaceholderText("Callsign"), "dlh10");
    await expect(await canvas.findByText("10 of 23 movements")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Clear filters" }));
    await expect(await canvas.findByText("23 movements")).toBeVisible();
    await expect(canvas.getByPlaceholderText("Callsign")).toHaveValue("");
  },
};

export const NothingMatches: Story = {
  play: async ({ canvas, canvasElement }) => {
    await userEvent.type(canvas.getByPlaceholderText("Callsign"), "zzz");
    await expectEmptyRow(canvasElement, "No movements match these filters");
  },
};

export const FilteredByChoice: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Kind/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: /Departure/ }));
    await expect(await canvas.findByText("8 of 23 movements")).toBeVisible();

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("checkbox")).toBeNull());
    await expect(canvas.getByRole("button", { name: /^Kind/ })).toHaveFocus();
  },
};

export const GroupedByDay: Story = {
  args: { isGrouped: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("rowheader", { name: "2026-12-15" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: /Newest first/ }));
    await expect(await canvas.findByRole("rowheader", { name: "2026-12-10" })).toBeVisible();
  },
};

export const Loading: Story = {
  args: { isLoading: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("region")).toHaveAttribute("aria-busy", "true");
    await expect(canvas.getByText("DLH122")).toBeInTheDocument();
  },
};

export const FirstLoad: Story = {
  args: { movements: null, isGrouped: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("table")).toBeVisible();
    await expect(canvas.getByText("Loading…")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled();
  },
};

export const Empty: Story = {
  args: { movements: [] },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("No movements")).toBeVisible();
    await expectEmptyRow(canvasElement, "No movements today");
    await expect(canvas.queryByRole("button", { name: "Clear filters" })).toBeNull();
  },
};

export const FirstLoadOnPhone: Story = {
  args: { movements: null },
  decorators: [onPhonePage(296)],
  play: async ({ canvasElement }) => {
    await expectPhonePageFits(canvasElement);
  },
};

export const EmptyOnPhone: Story = {
  args: { movements: [] },
  decorators: [onPhonePage(296)],
  play: async ({ canvasElement }) => {
    await expectEmptyRow(canvasElement, "No movements today");
    await expectPhonePageFits(canvasElement);
  },
};

export const Phone: Story = {
  decorators: [onPhonePage(366)],
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole("table")).toBeNull();
    await expect(canvas.queryByPlaceholderText("Callsign")).toBeNull();

    await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
    await expect(canvas.getByPlaceholderText("Callsign")).toBeVisible();
    await expectPhonePageFits(canvasElement);
  },
};
