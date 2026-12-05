import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { RouteEndCard } from "~/features/route/components/NavLog/RouteEndCard";
import { atWidth } from "../../../support/frames";

const meta = {
  title: "Current flight/Documents/Nav log/Route end",
  component: RouteEndCard,
  decorators: [atWidth(320)],
  args: { end: "departure", icao: "EDDF", runway: "07C", procedure: "OBOK3W" },
  parameters: {
    docs: {
      description: {
        component:
          "Above the nav log in the briefing's drawer, one for each end of the flight: the airport, the runway assigned to it and the SID or STAR the filed route names.",
      },
    },
  },
} satisfies Meta<typeof RouteEndCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Departure: Story = {
  play: async ({ canvasElement }) => {
    const card = within(within(canvasElement).getByRole("region", { name: "Departure" }));

    await expect(card.getByText("EDDF")).toBeVisible();
    await expect(card.getByText("07C")).toBeVisible();
    await expect(card.getByText("SID")).toBeVisible();
    await expect(card.getByText("OBOK3W")).toBeVisible();
  },
};

export const ArrivalWithoutRunway: Story = {
  args: { end: "arrival", icao: "KJFK", runway: null, procedure: "PARCH4" },
  parameters: {
    docs: { description: { story: "Until a runway is assigned it reads as a dash." } },
  },
  play: async ({ canvasElement }) => {
    const card = within(within(canvasElement).getByRole("region", { name: "Arrival" }));

    await expect(card.getByText("STAR")).toBeVisible();
    await expect(card.getByText("PARCH4")).toBeVisible();
    await expect(card.getByText("—")).toBeVisible();
  },
};

export const DirectRoute: Story = {
  args: { icao: "KBOS", runway: "04L", procedure: null },
  parameters: {
    docs: { description: { story: "A route that leaves on a direct leg names no SID." } },
  },
};
