import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { RepositionDistanceCell } from "~/features/aircraft/components/Table/RepositionDistanceCell";
import { atWidth } from "../../../../support/frames";

const meta = {
  title: "Operations/Operators/Aircraft/Movement table/Reposition distance",
  component: RepositionDistanceCell,
  decorators: [atWidth(96)],
  args: { distance: 3341.7 },
  parameters: {
    docs: {
      description: {
        component: "Stands where a flight shows its block time: a dashed line, and how far the aircraft was moved.",
      },
    },
  },
} satisfies Meta<typeof RepositionDistanceCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const LongHaul: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("3,342 nm")).toBeVisible();
  },
};
