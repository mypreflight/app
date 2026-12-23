import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect } from "storybook/test";
import { RunwaySurroundings } from "~/features/debrief/components/Chart/RunwaySurroundings";
import { landingDebrief } from "../../fixtures/debrief";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Ground beside the runway",
  component: RunwaySurroundings,
  decorators: [onCard],
  args: {
    ground: landingDebrief.ground,
    used: landingDebrief.exitTaxiway,
    pixelsPerMetre: 0.16,
    left: (along) => 20 + along * 0.16,
    top: (right) => 120 + right * 0.16,
  },
  render: (args) => (
    <svg viewBox="0 0 700 240" className="runway-ground w-full font-mono" aria-hidden={true}>
      <RunwaySurroundings {...args} />
    </svg>
  ),
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The taxiways, aprons and buildings beside the runway, in the colours of MyPreflight Map. The exit taken is yellow.",
      },
    },
  },
} satisfies Meta<typeof RunwaySurroundings>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NewYork: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("path[class*=yellow]")?.getAttribute("d")).toMatch(/^M/);
  },
};

export const NoExitFound: Story = {
  args: { used: null },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("path[class*=yellow]")?.getAttribute("d")).toBe("");
  },
};
