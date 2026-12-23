import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { OffsetDial } from "~/features/debrief/components/Instrument/OffsetDial";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Centreline dial",
  component: OffsetDial,
  decorators: [onCard],
  args: { right: 1.8, runwayWidth: 45 },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Where the aircraft was across the runway, to scale with its width.",
      },
    },
  },
} satisfies Meta<typeof OffsetDial>;

export default meta;

type Story = StoryObj<typeof meta>;

export const JustRight: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toBeVisible();
  },
};

export const FarLeft: Story = {
  args: { right: -14 },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toBeVisible();
    await expect(Number(canvasElement.querySelector("line")?.getAttribute("x1"))).toBeLessThan(0);
  },
};
