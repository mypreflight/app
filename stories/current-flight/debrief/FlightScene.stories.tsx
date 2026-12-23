import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { FlightScene } from "~/features/debrief/components/Instrument/FlightScene";
import { landingDebrief, takeoffDebrief } from "../../fixtures/debrief";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Aircraft from the side",
  component: FlightScene,
  decorators: [
    (Story) => (
      <div className="h-52">
        <Story />
      </div>
    ),
    onCard,
  ],
  args: {
    points: landingDebrief.trace,
    keyPoint: landingDebrief.key,
    keyLabel: "Touchdown",
    at: landingDebrief.key.at,
  },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The aircraft at the pitch it really had, drawn at the moment picked on the charts. It leaves the ground with the wheels and stays in view above that, where the line under it turns dashed. The teal line is the nose, the pink arrow the ground speed.",
      },
    },
  },
} satisfies Meta<typeof FlightScene>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Touchdown: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("img", { name: /from the side at touchdown/ })).toBeVisible();
  },
};

export const Climbing: Story = {
  args: {
    points: takeoffDebrief.trace,
    keyPoint: takeoffDebrief.key,
    keyLabel: "Lift-off",
    at: takeoffDebrief.key.at + 20_000,
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/^\+20\.\d s, [\d,]+ ft$/)).toBeVisible();
  },
};
