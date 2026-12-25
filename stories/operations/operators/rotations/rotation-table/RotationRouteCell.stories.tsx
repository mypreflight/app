import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { RotationRouteCell } from "~/features/rotation/components/Table/RotationRouteCell";
import { rotationFixture, shuttleLegs } from "../../../../fixtures/fleet";
import { atWidth, onCard } from "../../../../support/frames";

const meta = {
  title: "Operations/Operators/Rotations/Rotation table/Route",
  component: RotationRouteCell,
  decorators: [atWidth(420), onCard],
  args: { legs: rotationFixture().legs },
  argTypes: { legs: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The airports of a rotation in flown order with each leg's flight between them. Where a leg starts at another airport than the one before it ended, both airports are named with a gap between.",
      },
    },
  },
} satisfies Meta<typeof RotationRouteCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Connected: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText("BOS")).toHaveLength(2);
    await expect(canvas.getAllByText("PHL")).toHaveLength(1);
    await expect(canvas.getByText("AA4913")).toBeVisible();
  },
};

export const Broken: Story = {
  args: { legs: rotationFixture({ legs: [shuttleLegs[0], shuttleLegs[2]] }).legs },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText(/^(BOS|PHL|JFK)$/).map((code) => code.textContent)).toEqual([
      "BOS",
      "PHL",
      "JFK",
      "BOS",
    ]);
  },
};

export const NoLegs: Story = {
  args: { legs: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No legs yet")).toBeVisible();
  },
};
