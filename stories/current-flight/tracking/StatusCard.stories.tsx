import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { StatusCard } from "~/features/flight/components/Dashboard/Tracking/Card/StatusCard";
import { minutesFromNow, NOW } from "../../fixtures/trackingViews";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Current flight/Tracking/Status card",
  component: StatusCard,
  decorators: [atWidth(368)],
  args: {
    title: "Taxi out",
    next: {
      event: "Takeoff",
      moment: { time: minutesFromNow(9), scheduled: minutesFromNow(5), provenance: "estimated" },
    },
    now: NOW,
    hasNextStep: false,
  },
  parameters: {
    docs: {
      description: {
        component:
          "The first card beside every map: what the view ends with and when, what it began with, equally large once it has happened, and the figures that matter meanwhile.",
      },
    },
  },
} satisfies Meta<typeof StatusCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TaxiingOut: Story = {
  args: {
    reached: {
      event: "Off-block",
      moment: { time: minutesFromNow(-6), scheduled: minutesFromNow(-10), provenance: "actual" },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Estimated takeoff")).toBeVisible();
    await expect(canvas.getByText("in 9m")).toBeVisible();
    await expect(canvas.getByText("Off-block").parentElement).toHaveTextContent("4m late");
  },
};

export const Scheduled: Story = {
  args: {
    title: "In cruise",
    next: {
      event: "Landing",
      moment: { time: minutesFromNow(312), scheduled: minutesFromNow(312), provenance: "scheduled" },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Scheduled landing")).toBeVisible();
  },
};

export const OnBlock: Story = {
  args: {
    title: "Taxi in",
    reached: {
      event: "Landed",
      moment: { time: minutesFromNow(-9), scheduled: minutesFromNow(-39), provenance: "actual" },
    },
    next: {
      event: "On-block",
      moment: { time: minutesFromNow(-3), scheduled: minutesFromNow(-25), provenance: "actual" },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Landed").parentElement).toHaveTextContent("30m late");
    await expect(canvas.getByText("On-block").parentElement).toHaveTextContent("22m late");
  },
};
