import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, screen, userEvent } from "storybook/test";
import { DateColumnFilter } from "~/shared/ui/DataTable/DateColumnFilter";
import type { DayRange } from "~/shared/ui/DataTable/dataTable.model";
import { atWidth } from "../../support/frames";

function Dates() {
  const [range, setRange] = useState<DayRange>({ from: "2026-02-01", to: "2026-02-03" });

  return <DateColumnFilter label="Date" hint="Scheduled off-block, UTC" range={range} onChange={setRange} />;
}

const meta = {
  title: "Shared/Data table/Date filter",
  component: Dates,
  decorators: [atWidth(200)],
  parameters: {
    docs: {
      description: {
        component:
          "A column header that filters by UTC day. One press picks a day, a later day after it makes a range, and any other press starts again.",
      },
    },
  },
} satisfies Meta<typeof Dates>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OneDayThenARange: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Date/ });
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("button", { name: "4 February 2026" }));
    await expect(trigger).toHaveTextContent("04FEB");
    await userEvent.click(screen.getByRole("button", { name: "9 February 2026" }));
    await expect(trigger).toHaveTextContent("04–09FEB");
    await userEvent.click(screen.getByRole("button", { name: "2 February 2026" }));
    await expect(trigger).toHaveTextContent("02FEB");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    await expect(trigger).toHaveTextContent("Any date");
  },
};
