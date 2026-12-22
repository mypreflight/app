import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { DrawerAirportTab } from "~/features/airport/components/Drawer/DrawerAirportTab";
import { pinnedSnapshot } from "../../fixtures/airportsLibrary";
import { flightFixture } from "../../fixtures/flights";
import { frankfurt } from "../../fixtures/frankfurt";

const [boston] = flightFixture().airports;

const meta = {
  title: "App shell/Airport drawer/Airport tab",
  component: DrawerAirportTab,
  args: {
    airport: pinnedSnapshot(boston),
    flightRole: { short: "DEP", full: "Departure" },
    selected: false,
    inTabList: false,
    panelId: "airport-drawer-panel",
    onSelect: fn(),
  },
  parameters: {
    docs: {
      description: {
        component: `
One pinned airport: its outline, IATA and ICAO codes, its role on the pilot's flight and its name. In the closed row
it is a button that opens the airport's briefing; on the open sheet it is a tab, and the chosen tab joins the sheet
below it. Both look the same, so the sheet seems to rise from the row.
`,
      },
    },
  },
} satisfies Meta<typeof DrawerAirportTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheRow: Story = {
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole("button", {
      name: "Open the briefing for BOS, Boston Logan Intl, Departure",
    });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button);
    await expect(args.onSelect).toHaveBeenCalled();
  },
};

export const WithoutARole: Story = {
  args: { airport: pinnedSnapshot(frankfurt), flightRole: null },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "Open the briefing for FRA, Frankfurt am Main" }),
    ).toBeVisible();
  },
};

export const OnTheSheet: Story = {
  render: (args) => (
    <div role="tablist" aria-label="Pinned airports" className="flex gap-2 p-2">
      <DrawerAirportTab {...args} inTabList={true} selected={true} />
      <DrawerAirportTab
        {...args}
        airport={pinnedSnapshot(frankfurt)}
        flightRole={null}
        inTabList={true}
        selected={false}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [chosen, other] = canvas.getAllByRole("tab");
    await expect(chosen).toHaveAttribute("aria-selected", "true");
    await expect(chosen).toHaveAttribute("tabindex", "0");
    await expect(other).toHaveAttribute("tabindex", "-1");
    await expect(chosen).toHaveAttribute("aria-controls", "airport-drawer-panel");
  },
};
