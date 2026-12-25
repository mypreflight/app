import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import { GroupedChoiceColumnFilter } from "~/shared/ui/DataTable/GroupedChoiceColumnFilter";
import { atWidth } from "../../support/frames";

const onChange = fn();

const GROUPS = [
  { label: "On the ground", options: [{ value: "taxi", label: "Taxiing" }] },
  {
    label: "In the air",
    options: [
      { value: "climb", label: "Climbing" },
      { value: "cruise", label: "In cruise" },
    ],
  },
];

const meta = {
  title: "Shared/Data table/Grouped choice filter",
  component: GroupedChoiceColumnFilter,
  decorators: [atWidth(220)],
  args: { label: "Status", restingValue: "Any status", groups: GROUPS, values: [], onChange },
  beforeEach: () => {
    onChange.mockClear();
  },
  parameters: {
    docs: {
      description: {
        component:
          "A choice filter whose options come in groups, such as flight statuses by phase. A group's heading chooses the whole group, and pressing it again lets the group go.",
      },
    },
  },
} satisfies Meta<typeof GroupedChoiceColumnFilter>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WholeGroup: Story = {
  args: { values: ["taxi"] },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Status/ }));
    await userEvent.click(await screen.findByRole("button", { name: "In the air" }));
    await expect(onChange).toHaveBeenLastCalledWith(["taxi", "climb", "cruise"]);
  },
};

export const WholeGroupLetGo: Story = {
  args: { values: ["taxi", "climb", "cruise"] },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Status/ }));
    const heading = await screen.findByRole("button", { name: "In the air" });
    await expect(heading).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(heading);
    await expect(onChange).toHaveBeenLastCalledWith(["taxi"]);
  },
};
