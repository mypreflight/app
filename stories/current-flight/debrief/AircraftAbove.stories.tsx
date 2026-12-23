import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect } from "storybook/test";
import { AircraftAbove } from "~/features/debrief/components/Instrument/AircraftAbove";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Aircraft marker",
  component: AircraftAbove,
  decorators: [onCard],
  render: () => (
    <svg viewBox="-20 -14 40 28" className="h-24" aria-hidden={true}>
      <AircraftAbove />
    </svg>
  ),
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "The aircraft on the runway and on the centreline dial. It stands for any type.",
      },
    },
  },
} satisfies Meta<typeof AircraftAbove>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Marker: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("path")).toBeVisible();
  },
};
