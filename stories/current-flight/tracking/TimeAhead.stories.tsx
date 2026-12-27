import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { TimeAhead } from "~/features/flight/components/Dashboard/Tracking/Card/TimeAhead";
import { minutesFromNow, NOW } from "../../fixtures/trackingViews";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Current flight/Tracking/Time ahead",
  component: TimeAhead,
  decorators: [atWidth(184)],
  args: { label: "Top of descent", at: minutesFromNow(28), now: NOW },
  parameters: {
    docs: {
      description: {
        component:
          "A time the pilot acts on, shown as a figure with its countdown under it, never as a note in a corner.",
      },
    },
  },
} satisfies Meta<typeof TimeAhead>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Ahead: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("in 28m")).toBeVisible();
  },
};

export const HoursAhead: Story = {
  args: { label: "Oceanic entry, MALOT", at: minutesFromNow(80) },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("in 1h 20m")).toBeVisible();
  },
};

export const Passed: Story = {
  args: { at: minutesFromNow(-12) },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("12m ago")).toBeVisible();
  },
};
