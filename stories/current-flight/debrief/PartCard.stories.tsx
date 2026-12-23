import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { DebriefTile } from "~/features/debrief/components/Section/DebriefTile";
import { PartCard } from "~/features/debrief/components/Section/PartCard";

const meta = {
  title: "Current flight/Debrief/Part card",
  component: PartCard,
  args: {
    title: "Landing",
    designator: "31L",
    airport: "JFK",
    children: <DebriefTile title="Approach profile">The approach</DebriefTile>,
  },
  parameters: {
    layout: "padded",
    docs: {
      description: { component: "The takeoff or the landing: its runway and any note in the header, over its tiles." },
    },
  },
} satisfies Meta<typeof PartCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Landing: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("31L")).toBeVisible();
  },
};

export const RunwayNotFound: Story = {
  args: { designator: null, notes: ["This flight landed 2 times. The debrief shows the last landing."] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText(/^Runway/)).toBeNull();
    await expect(canvas.getByText(/landed 2 times/)).toBeVisible();
  },
};
