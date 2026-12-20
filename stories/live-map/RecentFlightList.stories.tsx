import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { RecentFlightList } from "~/features/live-map/components/Panel/RecentFlightList";
import { RECENT_FLIGHTS } from "../fixtures/liveMap";
import { atWidth } from "../support/frames";

const meta = {
  title: "Live map/Latest arrivals",
  component: RecentFlightList,
  decorators: [atWidth(328)],
  args: { flights: RECENT_FLIGHTS },
  argTypes: { flights: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "While nobody is on a public flight, the live map's panel lists the 8 public flights that came on block last, latest first: the airline's mark, flight number, airline, route, and when it came on block in UTC. Each opens the flight's page.",
      },
    },
  },
} satisfies Meta<typeof RecentFlightList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LatestArrivals: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole("region", { name: "Latest arrivals" });
    const links = within(list).getAllByRole("link");
    await expect(links).toHaveLength(8);
    await expect(links[0]).toHaveAttribute("href", "/map/17d2f703-957d-4ad1-a620-3c187a70c26a");
    await expect(within(links[0]).getByText("Today")).toBeVisible();
    await expect(within(links[2]).getByText("14:41 UTC")).toBeVisible();
    await expect(within(links[2]).getByText("Yesterday")).toBeVisible();
    await expect(within(links[5]).getByText("18:05 UTC")).toBeVisible();
    await expect(within(links[5]).getByText("30 Nov 2025")).toBeVisible();
  },
};

export const Diverted: Story = {
  args: { flights: RECENT_FLIGHTS.filter((flight) => flight.diversion !== null) },
  parameters: {
    docs: {
      description: { story: "A diverted flight shows the airport it came on block at, and says it diverted." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = canvas.getByRole("link", { name: /LH401/ });
    await expect(within(row).getByText("JFK → SNN")).toBeVisible();
    await expect(within(row).getByText("Diverted")).toBeVisible();
  },
};

export const WithoutAFin: Story = {
  args: { flights: RECENT_FLIGHTS.filter((flight) => flight.operator.icaoCode === "XMP") },
  parameters: { docs: { description: { story: "An airline without a fin shows its code, as in the live list." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("link", { name: /XP212/ })).toHaveAttribute(
      "href",
      "/map/4a5b6c7d-8e9f-4a0b-8c1d-2e3f4a5b6c7d",
    );
  },
};

export const NoneYet: Story = {
  args: { flights: [] },
  parameters: { docs: { description: { story: "With no arrival to list, nothing shows." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("region", { name: "Latest arrivals" })).toBeNull();
  },
};
