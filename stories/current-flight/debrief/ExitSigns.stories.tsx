import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { ExitSigns } from "~/features/debrief/components/Chart/ExitSigns";
import { landingDebrief } from "../../fixtures/debrief";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Exit names",
  component: ExitSigns,
  decorators: [onCard],
  args: {
    ground: landingDebrief.ground,
    frame: landingDebrief.frame,
    used: landingDebrief.exitTaxiway,
    pixelsPerMetre: 0.16,
    left: (along) => 20 + along * 0.16,
    top: (right) => 120 + right * 0.16,
    width: 700,
    upper: 0,
    lower: 240,
  },
  render: (args) => (
    <svg viewBox="0 0 700 240" className="runway-ground w-full font-mono" aria-hidden={true}>
      <ExitSigns {...args} />
    </svg>
  ),
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Each exit is named on its own taxiway. The one taken wears a yellow sign and keeps its place when names would collide.",
      },
    },
  },
} satisfies Meta<typeof ExitSigns>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NewYork: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll("rect")).toHaveLength(1);
    await expect(within(canvasElement).getByText(landingDebrief.exitTaxiway?.name ?? "No exit")).toBeVisible();
  },
};

export const NoExitFound: Story = {
  args: { used: null },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll("rect")).toHaveLength(0);
  },
};
