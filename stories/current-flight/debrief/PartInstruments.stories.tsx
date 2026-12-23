import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { PartInstruments } from "~/features/debrief/components/Instrument/PartInstruments";
import { landingDebrief } from "../../fixtures/debrief";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Dials",
  component: PartInstruments,
  decorators: [onCard],
  args: {
    keyPoint: landingDebrief.key,
    pitch: 4.4,
    bank: 0.2,
    peakG: landingDebrief.peakG,
    frame: landingDebrief.frame,
    offset: 1.8,
    offsetLabel: "Offset",
  },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Pitch and bank, speed, peak G and the distance from the centreline at lift-off or touchdown. On the speed dial the needle is the indicated speed and the triangle the ground speed.",
      },
    },
  },
} satisfies Meta<typeof PartInstruments>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Touchdown: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("4.4°")).toBeVisible();
    await expect(canvas.getByText("Level")).toBeVisible();
    await expect(canvas.getByText("Right")).toBeVisible();
  },
};

export const Banked: Story = {
  args: { bank: -3.2, offset: -7.5 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("3.2° left")).toBeVisible();
    await expect(canvas.getByText("Left")).toBeVisible();
  },
};

export const NoRunway: Story = {
  args: { frame: { ...landingDebrief.frame, runway: null }, peakG: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText("Offset")).toBeNull();
    await expect(canvas.getByText("—")).toBeVisible();
  },
};
