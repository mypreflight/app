import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { DataTablePager } from "~/shared/ui/DataTable/DataTablePager";
import { atWidth } from "../../support/frames";

const onPageChange = fn();

const meta = {
  title: "Shared/Data table/Pager",
  component: DataTablePager,
  decorators: [atWidth(724)],
  args: { page: 2, pageSize: 20, total: 1204, onPageChange },
  beforeEach: () => {
    onPageChange.mockClear();
  },
  parameters: {
    docs: { description: { component: "Which rows of the whole list the table shows, and the way to the next ones." } },
  },
} satisfies Meta<typeof DataTablePager>;

export default meta;

type Story = StoryObj<typeof meta>;

export const MiddlePage: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement).toHaveTextContent("21–40 of 1,204");
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await expect(onPageChange).toHaveBeenLastCalledWith(3);
    await userEvent.click(canvas.getByRole("button", { name: "Previous" }));
    await expect(onPageChange).toHaveBeenLastCalledWith(1);
  },
};

export const LastPage: Story = {
  args: { page: 3, total: 47 },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement).toHaveTextContent("41–47 of 47");
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled();
  },
};
