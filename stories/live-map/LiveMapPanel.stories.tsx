import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { createRef } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { LiveFlightList } from "~/features/live-map/components/Panel/LiveFlightList";
import { LiveMapPanel } from "~/features/live-map/components/Panel/LiveMapPanel";
import { LiveSearchResults } from "~/features/live-map/components/Panel/LiveSearchResults";
import { groupByPhase } from "~/features/live-map/model/calculation/livePhase.calculation";
import { searchLive } from "~/features/live-map/model/calculation/liveSearch.calculation";
import { LIVE_AIRPORTS, LIVE_FLIGHTS } from "../fixtures/liveMap";

const overMap: Decorator = (Story) => (
  <div className="relative h-[40rem] overflow-hidden rounded-2xl bg-gray-200 dark:bg-gray-800">
    <Story />
  </div>
);

const liveCount = (
  <span>
    <span className="font-semibold text-gray-900 dark:text-white">5 live</span> · 5 in view
  </span>
);

const seededList = (
  <LiveFlightList
    groups={groupByPhase(LIVE_FLIGHTS)}
    selectedId={null}
    onSelect={fn()}
    withHeadings={true}
    resetKey="list"
  />
);

const meta = {
  title: "Live map/Panel",
  component: LiveMapPanel,
  decorators: [overMap],
  args: {
    panelRef: createRef<HTMLElement>(),
    query: "",
    onQueryChange: fn(),
    onQuerySubmit: fn(),
    status: liveCount,
    notice: null,
    expanded: false,
    onExpandedChange: fn(),
    children: seededList,
  },
  argTypes: {
    panelRef: { control: false },
    status: { control: false },
    notice: { control: false },
    children: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The live map's panel: the wordmark, the search, how many flights are live and in view, a notice when positions stop, and the list, summary or search results under them. Docked on the left from 768px; below that a bottom sheet that opens when the search is focused or its chevron is pressed.",
      },
    },
  },
} satisfies Meta<typeof LiveMapPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Listing: Story = {
  parameters: { docs: { description: { story: "The seeded flights in view, listed by phase." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const panel = canvas.getByRole("complementary", { name: "Live flights" });
    await expect(within(panel).getByText(/5 in view/)).toBeVisible();
    await expect(within(panel).getByRole("heading", { name: /In the air/ })).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Clear search" })).toBeNull();
    const search = canvas.getByLabelText("Search live flights and airports");
    await userEvent.click(search);
    await expect(args.onExpandedChange).toHaveBeenCalledWith(true);
    await userEvent.type(search, "P");
    await expect(args.onQueryChange).toHaveBeenCalledWith("P");
    await userEvent.keyboard("{Enter}");
    await expect(args.onQuerySubmit).toHaveBeenCalledOnce();
  },
};

export const Searching: Story = {
  args: {
    query: "PHL",
    expanded: true,
    children: (
      <LiveSearchResults
        query="PHL"
        results={searchLive("PHL", LIVE_FLIGHTS, LIVE_AIRPORTS)}
        selectedId={null}
        onSelectFlight={fn()}
        onSelectAirport={fn()}
      />
    ),
  },
  parameters: {
    docs: { description: { story: "Something typed: the results replace the list, and it can be cleared." } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const search = canvas.getByLabelText("Search live flights and airports");
    await expect(search).toHaveValue("PHL");
    await expect(canvas.getByRole("button", { name: /KPHL/ })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Clear search" }));
    await expect(args.onQueryChange).toHaveBeenCalledWith("");
    await expect(search).toHaveFocus();
  },
};

export const PositionsStopped: Story = {
  args: {
    notice: (
      <p role="status" className="text-xs text-red-700 dark:text-red-400">
        Positions stopped updating at 14:32. Trying again every 10 seconds.
      </p>
    ),
  },
  parameters: {
    docs: {
      description: {
        story: "The feed failed after it had answered: the panel keeps the last positions and says when.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent("Positions stopped updating at 14:32");
    await expect(canvas.getByText(/5 in view/)).toBeVisible();
  },
};

export const Unavailable: Story = {
  args: {
    status: null,
    notice: (
      <p role="alert" className="text-xs text-red-700 dark:text-red-400">
        Live positions aren’t available right now. Trying again every 10 seconds.
      </p>
    ),
    children: null,
  },
  parameters: {
    docs: {
      description: {
        story:
          "The feed hasn't answered since the page opened: no counts, only the notice, in the header so a closed sheet shows it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent("Live positions aren’t available right now.");
    await expect(canvas.queryByText(/in view/)).toBeNull();
  },
};

export const PhoneSheet: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  parameters: {
    docs: {
      description: {
        story: "Below 768px the panel is a bottom sheet: closed it shows the header only, and its chevron opens it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button", { name: "Show the flight list" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByRole("heading", { name: /In the air/ })).toBeNull();
    await userEvent.click(toggle);
    await expect(args.onExpandedChange).toHaveBeenCalledWith(true);
  },
};
