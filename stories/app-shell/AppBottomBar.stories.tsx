import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, within } from "storybook/test";
import { FlightBottomBar } from "~/features/flight/components/Briefing/FlightBottomBar";
import { AppBottomBar } from "~/shared/ui/Shell/AppBottomBar";
import { pinnedSnapshot } from "../fixtures/airportsLibrary";
import { flightFixture } from "../fixtures/flights";
import { pinning, withPinnedAirports } from "../support/pins";

const flight = flightFixture();

const meta = {
  title: "App shell/Bottom bar",
  component: AppBottomBar,
  decorators: [withPinnedAirports],
  beforeEach: pinning(flight.airports.map(pinnedSnapshot)),
  parameters: {
    docs: {
      description: {
        component:
          "The bar below the outlet, from `md` up. It belongs to the page, which fills it through `ShellSlotPortal` with `ShellSlot.BottomBar`, and it takes no room while the page leaves it empty. The flight page puts the pinned airports and its abnormal actions there (`FlightBottomBar`).",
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
        flight={flight}
        canDeclareEmergency={true}
        canReportDiversion={true}
        onDeclareEmergency={fn()}
        onReportDiversion={fn()}
      />
    </AppBottomBar>
  ),
  parameters: { docs: { description: { story: "AA4912 in cruise, with its three airports pinned." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(within(canvas.getByRole("list", { name: "Pinned airports" })).getAllByRole("listitem")).toHaveLength(
      3,
    );
    await expect(canvas.getByRole("button", { name: "Declare emergency" })).toBeVisible();
  },
};
