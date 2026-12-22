import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, within } from "storybook/test";
import { FlightBottomBar } from "~/features/flight/components/Briefing/FlightBottomBar";
import { AppBottomBar } from "~/shared/ui/Shell/AppBottomBar";

const meta = {
  title: "App shell/Bottom bar",
  component: AppBottomBar,
  parameters: {
    docs: {
      description: {
        component:
          "The bar below the outlet, from `md` up. It belongs to the page, which fills it through `ShellSlotPortal` with `ShellSlot.BottomBar`, and it takes no room while the page leaves it empty. Operations and admins see it this way; a pilot gets the pinned airports drawer in its place (`PinnedAirportsDrawer`), which sets what the page puts here at the end of its row.",
      },
    },
  },
} satisfies Meta<typeof AppBottomBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnAFlightPage: Story = {
  render: () => (
    <AppBottomBar>
      <FlightBottomBar
        canDeclareEmergency={true}
        canReportDiversion={true}
        onDeclareEmergency={fn()}
        onReportDiversion={fn()}
      />
    </AppBottomBar>
  ),
  parameters: { docs: { description: { story: "The flight page's abnormal actions, in cruise." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Declare emergency" })).toBeVisible();
  },
};
