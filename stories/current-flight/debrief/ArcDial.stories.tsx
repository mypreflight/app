import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { ArcDial } from "~/features/debrief/components/Instrument/ArcDial";
import { PlotTone } from "~/features/debrief/model/plot.model";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Round dial",
  component: ArcDial,
  decorators: [onCard],
  args: { tone: PlotTone.Speed, domain: [0, 200], step: 40, from: 0, value: 135, second: 128 },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "One figure on a round scale, coloured like its line on the charts. A second figure on the same scale is the triangle.",
      },
    },
  },
} satisfies Meta<typeof ArcDial>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Speed: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toBeVisible();
    await expect(canvasElement.querySelectorAll("path[class*=pink]")).toHaveLength(2);
  },
};

export const NotRecorded: Story = {
  args: { value: null, second: null },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toBeVisible();
    await expect(canvasElement.querySelectorAll("path[class*=pink]")).toHaveLength(0);
  },
};
