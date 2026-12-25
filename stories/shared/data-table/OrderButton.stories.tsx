import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { OrderButton } from "~/shared/ui/DataTable/OrderButton";

const onChange = fn();

const meta = {
  title: "Shared/Data table/Order button",
  component: OrderButton,
  args: { order: "newest", onChange },
  beforeEach: () => {
    onChange.mockClear();
  },
  parameters: { docs: { description: { component: "Names the order a dated list is in and turns it round." } } },
} satisfies Meta<typeof OrderButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NewestFirst: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Newest first/ }));
    await expect(onChange).toHaveBeenCalledWith("oldest");
  },
};

export const OldestFirst: Story = {
  args: { order: "oldest" },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Oldest first/ }));
    await expect(onChange).toHaveBeenCalledWith("newest");
  },
};
