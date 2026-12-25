import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { TextColumnFilter } from "~/shared/ui/DataTable/TextColumnFilter";
import { atWidth } from "../../support/frames";

const onChange = fn();

const meta = {
  title: "Shared/Data table/Text filter",
  component: TextColumnFilter,
  decorators: [atWidth(260)],
  args: { label: "Flight", placeholder: "Number or registration", value: "", onChange, delayMs: 250 },
  beforeEach: () => {
    onChange.mockClear();
  },
  parameters: {
    docs: {
      description: {
        component:
          "A column header that is a search field. It asks for the list once the typing pauses, not on every letter, and shows the text the address already holds.",
      },
    },
  },
} satisfies Meta<typeof TextColumnFilter>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WaitsForAPause: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "lh4");
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith("lh4"));
    await expect(onChange).toHaveBeenCalledTimes(1);
  },
};

export const FollowsTheAddress: Story = {
  args: { value: "AA49" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("searchbox")).toHaveValue("AA49");
    await expect(onChange).not.toHaveBeenCalled();
  },
};
