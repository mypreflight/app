import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { ClimbGradient } from "~/features/debrief/components/Section/ClimbGradient";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Climb gradient",
  component: ClimbGradient,
  decorators: [onCard],
  args: { climb: { fromHeight: 0, toHeight: 1500, rate: 3847, gradient: 1190 } },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "How steeply the aircraft climbed, drawn at its real angle.",
      },
    },
  },
} satisfies Meta<typeof ClimbGradient>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Steep: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("3,847")).toBeVisible();
    await expect(canvas.getByText("1,190")).toBeVisible();
  },
};
