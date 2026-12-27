import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { FlightTopBar } from "~/features/flight/components/Dashboard/Tracking/Header/FlightTopBar";
import { AppTopBar } from "~/shared/ui/Shell/AppTopBar";
import { natFlight } from "../fixtures/briefing";

const ACCOUNT = { name: "Rick Doe", email: "cabin-crew@example.com" };

const meta = {
  title: "App shell/Top bar",
  component: AppTopBar,
  args: {
    account: ACCOUNT,
    discordInviteUrl: "https://discord.gg/example",
    version: "2.173.0",
  },
  parameters: {
    docs: {
      description: {
        component:
          "The bar above the outlet, from `md` up. Its left side belongs to the page, which fills it through `ShellSlotPortal` with `ShellSlot.TopBar`; the account menu sits at its right end. While the side menu's panel is hidden, the bar starts with the button that shows it again (`onShowMenu`, which `AppShellBars` passes only then).",
      },
    },
  },
} satisfies Meta<typeof AppTopBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnAFlightPage: Story = {
  render: (args) => (
    <AppTopBar {...args}>
      <FlightTopBar flight={natFlight()} diverted={false} now={new Date()} />
    </AppTopBar>
  ),
  parameters: { docs: { description: { story: "The flight page puts the flight's identity on the left." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "LH82" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Account menu, Rick Doe" })).toBeVisible();
  },
};

export const OnAFlightPageWithTheMenuHidden: Story = {
  args: { onShowMenu: fn() },
  render: (args) => (
    <AppTopBar {...args}>
      <FlightTopBar flight={natFlight()} diverted={false} now={new Date()} />
    </AppTopBar>
  ),
  parameters: {
    docs: {
      description: { story: "The pilot hid the flight's panel: the button that shows it again sits left of the fin." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const show = canvas.getByRole("button", { name: "Show the menu" });
    const fin = canvas.getByRole("heading", { name: "LH82" });

    await expect(show.getBoundingClientRect().right).toBeLessThan(fin.getBoundingClientRect().left);
    await userEvent.click(show);
    await expect(args.onShowMenu).toHaveBeenCalled();
  },
};

export const WithoutPageContent: Story = {
  parameters: { docs: { description: { story: "A page that adds nothing leaves the account menu alone." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Account menu, Rick Doe" })).toBeVisible();
  },
};
