import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { AircraftHistoryBand } from "~/features/aircraft/components/History/AircraftHistoryBand";
import { NO_AIRCRAFT_HISTORY_FILTER } from "~/features/aircraft/model/aircraftHistory.model";
import {
  aircraftHistoryOperators,
  aircraftHistoryTotals,
} from "~/features/aircraft/model/calculation/aircraftHistory.calculation";
import { aircraftHistoryEntries, singleAirlineEntries } from "../../fixtures/aircraftHistory";
import { CARD_WIDTHS, expectPhonePageFits, onPhonePage } from "../../support/frames";

const meta = {
  title: "Library/Aircraft history/Search band",
  component: AircraftHistoryBand,
  args: {
    totals: aircraftHistoryTotals(aircraftHistoryEntries),
    operators: aircraftHistoryOperators(aircraftHistoryEntries),
    filter: NO_AIRCRAFT_HISTORY_FILTER,
    onFilterChange: fn(),
  },
  argTypes: {
    totals: { description: "How many airframes, types and airlines the pilot has flown, and the block time on them." },
    operators: { description: "The airlines flown, by IATA code; a chip for each when there is more than one." },
    filter: { description: "The search and the airline chosen, as the page's address holds them." },
    onFilterChange: { description: "Called with the new filter on every keystroke and chip press." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The top of Aircraft history: a sky band at the pilot's time of day with the totals, a search over registrations, types,
liveries, airlines, flight numbers and airports, and a chip for each airline flown. Escape clears the search, and
pressing the chosen airline again shows every airline.
`,
      },
    },
  },
  render: function Render(args) {
    const [filter, setFilter] = useState(args.filter);

    return (
      <AircraftHistoryBand
        {...args}
        filter={filter}
        onFilterChange={(next) => {
          setFilter(next);
          args.onFilterChange(next);
        }}
      />
    );
  },
} satisfies Meta<typeof AircraftHistoryBand>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Totals: Story = {
  parameters: { docs: { description: { story: "The page as it opens, with three airlines flown." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "The aircraft you’ve flown" })).toBeVisible();
    await expect(canvas.getByText("Airframes").nextElementSibling).toHaveTextContent("7");
    await expect(canvas.getByText("Types").nextElementSibling).toHaveTextContent("4");
    await expect(canvas.getByText("Airlines").nextElementSibling).toHaveTextContent("3");
    await expect(canvas.getByText("29h 30m")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "All", pressed: true })).toBeVisible();
    await userEvent.type(canvas.getByRole("searchbox", { name: "Find an aircraft" }), "n7");
    await expect(args.onFilterChange).toHaveBeenLastCalledWith({ query: "n7", airline: null });
  },
};

export const ChoosingAnAirline: Story = {
  parameters: {
    docs: {
      description: { story: "Pressing an airline's chip filters to it; pressing it again shows every airline." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const lufthansa = canvas.getByRole("button", { name: "LH" });
    await userEvent.click(lufthansa);
    await expect(args.onFilterChange).toHaveBeenLastCalledWith({ query: "", airline: "DLH" });
    await expect(lufthansa).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(lufthansa);
    await expect(args.onFilterChange).toHaveBeenLastCalledWith({ query: "", airline: null });
  },
};

export const Searching: Story = {
  args: { filter: { query: "heritage", airline: null } },
  parameters: { docs: { description: { story: "While the pilot searches; Escape clears it." } } },
  play: async ({ canvasElement, args }) => {
    const search = within(canvasElement).getByRole("searchbox", { name: "Find an aircraft" });
    await expect(search).toHaveValue("heritage");
    await userEvent.type(search, "{Escape}");
    await expect(args.onFilterChange).toHaveBeenLastCalledWith({ query: "", airline: null });
  },
};

export const OneAirline: Story = {
  args: {
    totals: aircraftHistoryTotals(singleAirlineEntries),
    operators: aircraftHistoryOperators(singleAirlineEntries),
  },
  parameters: { docs: { description: { story: "Everything flown for one airline: no chips to choose from." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Airline")).toBeVisible();
    await expect(canvas.queryByRole("group", { name: "Airline" })).toBeNull();
  },
};

export const OnAPhone: Story = {
  decorators: [onPhonePage(CARD_WIDTHS.phone)],
  parameters: {
    docs: {
      description: {
        story: "On a phone the totals stand two by two and the chips scroll sideways inside the band.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Block time")).toBeVisible();
    await expectPhonePageFits(canvasElement);
  },
};
