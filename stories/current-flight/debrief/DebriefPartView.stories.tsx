import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import { DebriefPartView } from "~/features/debrief/components/DebriefPartView";
import { landingDebrief, takeoffDebrief } from "../../fixtures/debrief";

const meta = {
  title: "Current flight/Debrief/Takeoff or landing",
  component: DebriefPartView,
  args: { airport: { iataCode: "JFK" }, part: landingDebrief, isFitted: false },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "One part of the flight: the runway, its headline figure, then its profiles. Notes about the recording itself, such as a bounce or a faster simulation rate, come with it.",
      },
    },
  },
} satisfies Meta<typeof DebriefPartView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Landing: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Sink rate at touchdown" })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Landing" })).toBeVisible();
  },
};

export const Takeoff: Story = {
  args: { airport: { iataCode: "FRA" }, part: takeoffDebrief },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Speed at lift-off" })).toBeVisible();
    await waitFor(() => expect(canvas.getByText(/m roll, \d+% of the runway/)).toBeVisible());
  },
};

export const Bounced: Story = {
  args: { part: { ...landingDebrief, bounces: 1 } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/left the runway again once/)).toBeVisible();
  },
};
