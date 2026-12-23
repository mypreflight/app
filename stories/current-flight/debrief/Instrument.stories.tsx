import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { AttitudeDial } from "~/features/debrief/components/Instrument/AttitudeDial";
import { Instrument } from "~/features/debrief/components/Instrument/Instrument";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Dial row",
  component: Instrument,
  decorators: [onCard],
  args: {
    label: "Pitch",
    value: "4.4°",
    note: "Level",
    children: <AttitudeDial pitch={4.4} bank={0} />,
  },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "A dial with its label, its figure and a short note beside it.",
      },
    },
  },
} satisfies Meta<typeof Instrument>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Pitch: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("term")).toHaveTextContent("Pitch");
    await expect(canvas.getByText("4.4°")).toBeVisible();
  },
};
