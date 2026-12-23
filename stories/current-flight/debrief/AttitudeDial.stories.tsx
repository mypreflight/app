import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AttitudeDial } from "~/features/debrief/components/Instrument/AttitudeDial";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Pitch dial",
  component: AttitudeDial,
  decorators: [onCard],
  args: { pitch: 4.4, bank: 0 },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "The horizon as the cockpit shows it: the ladder is in steps of five degrees.",
      },
    },
  },
} satisfies Meta<typeof AttitudeDial>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NoseUp: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toBeVisible();
  },
};

export const Banked: Story = {
  args: { pitch: -2, bank: 12 },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toBeVisible();
    await expect(canvasElement.querySelector("g[transform^='rotate(-12)']")).not.toBeNull();
  },
};
