import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { FlightCategoryBadge } from "~/features/airport/components/Briefing/FlightCategoryBadge";
import { FlightCategory } from "~/features/airport/model/metar.model";

const meta = {
  title: "Library/Airport briefing/Flight category badge",
  component: FlightCategoryBadge,
  args: { category: FlightCategory.Vfr },
  parameters: {
    docs: {
      description: {
        component:
          "The flight category of a METAR, a trend or a TAF period, from its ceiling and visibility by the US thresholds: LIFR below 500 ft or 1 SM, IFR below 1,000 ft or 3 SM, MVFR up to 3,000 ft or 5 SM, VFR above. The TAF timeline takes its colours from it.",
      },
    },
  },
} satisfies Meta<typeof FlightCategoryBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EveryCategory: Story = {
  render: () => (
    <p className="flex gap-2">
      {[FlightCategory.Vfr, FlightCategory.Mvfr, FlightCategory.Ifr, FlightCategory.Lifr].map((category) => (
        <FlightCategoryBadge key={category} category={category} />
      ))}
    </p>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const name of ["VFR", "MVFR", "IFR", "LIFR"]) {
      await expect(canvas.getByText(name)).toBeVisible();
    }
  },
};
