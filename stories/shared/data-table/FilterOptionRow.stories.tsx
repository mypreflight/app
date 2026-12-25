import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { FilterOptionRow } from "~/shared/ui/DataTable/FilterOptionRow";
import { atWidth } from "../../support/frames";

const onToggle = fn();

const meta = {
  title: "Shared/Data table/Filter option",
  component: FilterOptionRow,
  decorators: [atWidth(280)],
  args: { option: { value: "vera", label: "Vera Doe", detail: "UK-40418" }, isSelected: false, onToggle },
  beforeEach: () => {
    onToggle.mockClear();
  },
  parameters: {
    docs: {
      description: {
        component:
          "One value in a filter: a checkbox, its name and, where it helps, a second line. Pressing anywhere on it toggles it.",
      },
    },
  },
} satisfies Meta<typeof FilterOptionRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NotChosen: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("Vera Doe"));
    await expect(onToggle).toHaveBeenCalledWith("vera");
    await expect(canvas.getByText("UK-40418")).toBeVisible();
  },
};

export const Chosen: Story = {
  args: { isSelected: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox", { name: /Vera Doe/ })).toBeChecked();
  },
};
