import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { AircraftHistoryList } from "~/features/aircraft/components/History/AircraftHistoryList";
import { NO_AIRCRAFT_HISTORY_FILTER } from "~/features/aircraft/model/aircraftHistory.model";
import { aircraftHistoryEntries } from "../../fixtures/aircraftHistory";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Library/Aircraft history/Page",
  component: AircraftHistoryList,
  decorators: [atWidth(1096)],
  args: {
    entries: aircraftHistoryEntries,
    status: "ready",
    onRetry: fn(),
    filter: NO_AIRCRAFT_HISTORY_FILTER,
    onFilterChange: fn(),
  },
  argTypes: {
    entries: { description: "Every airframe the pilot has checked in on, the latest check-in first." },
    status: { description: "Whether the history is loading, has loaded or failed to load." },
    onRetry: { description: "Loads the history again after it failed." },
    filter: { description: "The search and the airline chosen, from the page's address (`q`, `airline`)." },
    onFilterChange: { description: "Writes the filter back to the page's address." },
  },
  parameters: {
    docs: {
      description: {
        component: `
\`/aircraft-history\`: every airframe the pilot has checked in on, once each, however often they flew it, read in one
request (\`GET /api/v1/user/me/aircraft-history\`) and filtered in the browser.

- **Search band.** The totals, the search and a chip for each airline flown.
- **Airlines.** The airframes stand in line by airline, the airline flown most recently first, each airline with its
  airframes, flights and block time.
- **Aircraft cards.** The art in its plate, the registration, type, livery, the routes flown with it, flights, block
  time, first and last flown, and where it is now against where the pilot left it. A card opens the aircraft's page.
`,
      },
    },
  },
  render: function Render(args) {
    const [filter, setFilter] = useState(args.filter);

    return (
      <AircraftHistoryList
        {...args}
        filter={filter}
        onFilterChange={(next) => {
          setFilter(next);
          args.onFilterChange(next);
        }}
      />
    );
  },
} satisfies Meta<typeof AircraftHistoryList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ByAirline: Story = {
  parameters: { docs: { description: { story: "A pilot who has flown seven airframes for three airlines." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "The aircraft you’ve flown",
      "American Airlines",
      "Lufthansa",
      "Cargolux",
    ]);
    await expect(canvas.getAllByRole("article")).toHaveLength(7);
  },
};

export const Searching: Story = {
  parameters: {
    docs: { description: { story: "Searching for an airport keeps the airframes that have flown there." } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("searchbox", { name: "Find an aircraft" }), "frankfurt");
    await expect(args.onFilterChange).toHaveBeenLastCalledWith({ query: "frankfurt", airline: null });
    await expect(canvas.getAllByRole("article").map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "D-AIMK",
      "D-AIMF",
      "LX-VCA",
    ]);
  },
};

export const OneAirlineChosen: Story = {
  args: { filter: { query: "", airline: "DLH" } },
  parameters: { docs: { description: { story: "Opened with `?airline=dlh`: only Lufthansa's airframes." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "LH", pressed: true })).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "Lufthansa" })).toBeVisible();
    await expect(canvas.queryByRole("heading", { name: "American Airlines" })).toBeNull();
  },
};

export const NothingMatches: Story = {
  args: { filter: { query: "concorde", airline: null } },
  parameters: { docs: { description: { story: "A search nothing matches; Clear filter shows everything again." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("No aircraft match your filter")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Clear filter" }));
    await expect(args.onFilterChange).toHaveBeenLastCalledWith(NO_AIRCRAFT_HISTORY_FILTER);
    await expect(canvas.getAllByRole("article")).toHaveLength(7);
  },
};

export const NoAircraftYet: Story = {
  args: { entries: [] },
  parameters: { docs: { description: { story: "A pilot who hasn't checked in on a flight yet." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("No aircraft yet")).toBeVisible();
    await expect(canvas.queryByRole("searchbox")).toBeNull();
  },
};

export const Loading: Story = {
  args: { status: "loading", entries: [] },
  parameters: { docs: { description: { story: "While the history loads." } } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[aria-hidden="true"].animate-pulse')).not.toBeNull();
    await expect(within(canvasElement).queryByText("No aircraft yet")).toBeNull();
  },
};

export const LoadFailed: Story = {
  args: { status: "failed", entries: [] },
  parameters: {
    docs: { description: { story: "The history couldn't be loaded; Try again asks for it once more." } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent("Your aircraft history could not be loaded");
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};
