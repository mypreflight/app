import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { ColumnHeading } from "~/shared/ui/DataTable/ColumnHeading";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Shared/Data table/Column heading",
  component: ColumnHeading,
  decorators: [atWidth(140)],
  args: { label: "Block" },
  parameters: {
    docs: {
      description: {
        component:
          "The header of a column that has no filter. A column of buttons keeps its name for screen readers only.",
      },
    },
  },
} satisfies Meta<typeof ColumnHeading>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Shown: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Block")).toBeVisible();
  },
};

export const OnlyForScreenReaders: Story = {
  args: { label: "Actions", isHidden: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Actions")).toHaveClass("sr-only");
  },
};
