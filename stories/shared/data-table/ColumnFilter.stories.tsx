import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { ColumnFilter } from "~/shared/ui/DataTable/ColumnFilter";
import { atWidth } from "../../support/frames";

const onClear = fn();

const meta = {
  title: "Shared/Data table/Filter panel",
  component: ColumnFilter,
  decorators: [atWidth(200)],
  args: {
    label: "Wake",
    restingValue: "Any category",
    value: null,
    hint: "Any of these",
    onClear,
    children: "The choices",
  },
  beforeEach: () => {
    onClear.mockClear();
  },
  parameters: {
    docs: {
      description: {
        component:
          "The panel every choice and date filter opens under its column header. The header names the choice, and Escape, Tab past the last control or a press outside closes the panel.",
      },
    },
  },
} satisfies Meta<typeof ColumnFilter>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Resting: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Wake/ });
    await expect(trigger).toHaveTextContent("Any category");
    await userEvent.click(trigger);
    const panel = await screen.findByRole("dialog", { name: "Filter by wake" });
    await waitFor(() => expect(panel).toBeVisible());
    await expect(screen.getByRole("button", { name: "Clear" })).toBeDisabled();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();
  },
};

export const Chosen: Story = {
  args: { value: "Heavy" },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Wake/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Clear" }));
    await expect(onClear).toHaveBeenCalledTimes(1);
  },
};
