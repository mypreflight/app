import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { DelayMinutesCell } from "~/features/delay/components/Table/DelayMinutesCell";
import { allocatedDelay, partlyAllocatedDelay } from "../../../fixtures/delays";
import { atWidth, onCard } from "../../../support/frames";

const meta = {
  title: "Operations/Delay reviews/Delay table/Delay",
  component: DelayMinutesCell,
  decorators: [atWidth(180), onCard],
  args: { delayRequest: partlyAllocatedDelay.delayRequest },
  argTypes: { delayRequest: { control: false } },
  parameters: {
    docs: {
      description: {
        component: "How late the flight left, and in amber how many of those minutes no report gives a reason for.",
      },
    },
  },
} satisfies Meta<typeof DelayMinutesCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PartlyAllocated: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("18")).toBeVisible();
    await expect(canvas.getByText("8 min unallocated")).toBeVisible();
  },
};

export const AllAllocated: Story = {
  args: { delayRequest: allocatedDelay.delayRequest },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("All allocated")).toBeVisible();
  },
};
