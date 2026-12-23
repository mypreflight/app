import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { DebriefFact } from "~/features/debrief/components/Section/DebriefFact";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Fact row",
  component: DebriefFact,
  args: { label: "Indicated speed", value: "135", unit: "kt", note: "128 kt over the ground" },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "One reading on one row: the label with what puts it in context, and the figure at the end.",
      },
    },
  },
  decorators: [
    (Story) => (
      <dl>
        <Story />
      </dl>
    ),
    atWidth(320),
  ],
} satisfies Meta<typeof DebriefFact>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Recorded: Story = {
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
