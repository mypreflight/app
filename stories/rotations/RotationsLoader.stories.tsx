import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { PilotRotationsLoader } from "~/features/rotation/components/PilotRotationsLoader";

const meta = {
  title: "Rotations/Loader",
  component: PilotRotationsLoader,
  parameters: {
    docs: {
      description: {
        component: `
What the Rotations page and a rotation's page show while the rotations and the flights flown load: the active card's
shape and a tinted card with three rows in a tile, pulsing.`,
      },
    },
  },
} satisfies Meta<typeof PilotRotationsLoader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loading: Story = {
  parameters: { docs: { description: { story: "The first load, before any rotation has arrived." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status", { name: "Loading rotations" })).toBeVisible();
  },
};
