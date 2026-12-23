import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { DebriefFigure } from "~/features/debrief/components/Section/DebriefFigure";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Figure",
  component: DebriefFigure,
  args: { label: "Indicated speed", value: "135", unit: "kt", note: "128 kt over the ground" },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "One reading: its label, the figure with its unit, and one line that puts it in context. It stands alone inside a tile, or is a tile of its own.",
      },
    },
  },
  decorators: [
    (Story) => (
      <dl>
        <Story />
      </dl>
    ),
    atWidth(200),
  ],
} satisfies Meta<typeof DebriefFigure>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AsATile: Story = {
  args: { isTile: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("135")).toBeVisible();
    await expect(canvas.getByText("128 kt over the ground")).toBeVisible();
  },
};

export const NotRecorded: Story = {
  args: { label: "Over the threshold", value: "—", unit: undefined, note: "Not recorded" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Not recorded")).toBeVisible();
  },
};
