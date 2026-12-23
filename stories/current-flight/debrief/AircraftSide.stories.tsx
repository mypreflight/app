import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect } from "storybook/test";
import { AircraftAbove } from "~/features/debrief/components/Instrument/AircraftAbove";
import { AircraftSide } from "~/features/debrief/components/Instrument/AircraftSide";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Aircraft drawings",
  component: AircraftSide,
  decorators: [onCard],
  args: { isGearDown: true },
  render: (args) => (
    <svg viewBox="-10 -45 220 75" className="w-full" aria-hidden={true}>
      <AircraftSide {...args} />
    </svg>
  ),
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "The airliner from the side and from above. It stands for any aircraft, not for the type flown.",
      },
    },
  },
} satisfies Meta<typeof AircraftSide>;

export default meta;

type Story = StoryObj<typeof meta>;

export const GearDown: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll("circle")).toHaveLength(3);
  },
};

export const GearUp: Story = {
  args: { isGearDown: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll("circle")).toHaveLength(0);
  },
};

export const FromAbove: Story = {
  render: () => (
    <svg viewBox="-20 -14 40 28" className="h-24" aria-hidden={true}>
      <AircraftAbove />
    </svg>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("path")).toBeVisible();
  },
};
