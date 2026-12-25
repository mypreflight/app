import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { MonthCalendar } from "~/shared/ui/DataTable/MonthCalendar";
import { atWidth } from "../../support/frames";

const onPick = fn();

const meta = {
  title: "Shared/Data table/Month calendar",
  component: MonthCalendar,
  decorators: [atWidth(296)],
  args: { range: { from: "2026-02-27", to: "2026-03-02" }, onPick },
  beforeEach: () => {
    onPick.mockClear();
  },
  parameters: {
    docs: {
      description: {
        component:
          "One month of UTC days, Monday first, opened on the month of the chosen day. Arrow keys move between days, so the whole month is one Tab stop.",
      },
    },
  },
} satisfies Meta<typeof MonthCalendar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Range: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "27 February 2026" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(canvas.getByRole("button", { name: "Next month" }));
    await expect(canvas.getByRole("button", { name: "2 March 2026" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(canvas.getByRole("button", { name: "31 March 2026" }));
    await expect(onPick).toHaveBeenCalledWith("2026-03-31");
  },
};

export const MovedByArrows: Story = {
  play: async ({ canvas }) => {
    canvas.getByRole("button", { name: "27 February 2026" }).focus();
    await userEvent.keyboard("{ArrowUp}{ArrowLeft}");
    await expect(canvas.getByRole("button", { name: "19 February 2026" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(onPick).toHaveBeenCalledWith("2026-02-19");
  },
};
