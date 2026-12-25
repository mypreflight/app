import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { DelayReportsCell } from "~/features/delay/components/Table/DelayReportsCell";
import { acceptedDelay, partlyAllocatedDelay } from "../../../fixtures/delays";
import { atWidth, onCard } from "../../../support/frames";

const meta = {
  title: "Operations/Delay reviews/Delay table/Reports",
  component: DelayReportsCell,
  decorators: [atWidth(320), onCard],
  args: { review: partlyAllocatedDelay },
  argTypes: { review: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "How many reports wait for a decision, with the reasons they give. Once every report is decided it counts the decisions instead.",
      },
    },
  },
} satisfies Meta<typeof DelayReportsCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Waiting: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 to decide")).toBeVisible();
    await expect(canvas.getByText("ATC startup delay, Fuelling / defuelling")).toBeVisible();
  },
};

export const Decided: Story = {
  args: { review: acceptedDelay },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 accepted")).toBeVisible();
    await expect(canvas.getByText("Loading error, Enroute slot delay")).toBeVisible();
  },
};
