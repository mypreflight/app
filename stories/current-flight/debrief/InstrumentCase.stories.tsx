import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect } from "storybook/test";
import { InstrumentCase } from "~/features/debrief/components/Instrument/InstrumentCase";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Dial case",
  component: InstrumentCase,
  decorators: [onCard],
  args: { children: <circle r={6} fill="var(--lamp)" /> },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The case every dial sits in: gray like the refueller and the containers, with four screws, on its own small Plate.",
      },
    },
  },
} satisfies Meta<typeof InstrumentCase>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toBeVisible();
  },
};
