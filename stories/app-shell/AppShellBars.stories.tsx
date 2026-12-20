import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { type AuthContextType, UseAuth } from "~/app-state/useAuth";
import { ShellSlot, ShellSlotPortal, ShellSlotsProvider } from "~/app-state/useShellSlots";
import { FlightBottomBar } from "~/features/flight/components/Briefing/FlightBottomBar";
import type { User } from "~/features/user/model/user.model";
import { AppShellBars } from "~/shared/ui/Shell/AppShellBars";
import { pinnedSnapshot } from "../fixtures/airportsLibrary";
import { flightFixture } from "../fixtures/flights";
import { pinning, withPinnedAirports } from "../support/pins";

const flight = flightFixture();

const OUTLET = (
  <main className="flex flex-1 items-center justify-center rounded-2xl border border-gray-200 bg-gray-100 text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
    Outlet
  </main>
);

const signedIn = {
  user: { name: "Rick Doe", email: "cabin-crew@example.com" } as User,
  isLoading: false,
} as AuthContextType;

const meta = {
  title: "App shell/Shell bars",
  component: AppShellBars,
  decorators: [
    (Story) => (
      <UseAuth.Provider value={signedIn}>
        <ShellSlotsProvider>
          <div className="flex h-96">
            <Story />
          </div>
        </ShellSlotsProvider>
      </UseAuth.Provider>
    ),
  ],
  args: {
    children: OUTLET,
  },
  parameters: {
    docs: {
      description: {
        component:
          "Wraps the outlet in `AppLayout`, beside the side menu: the top bar with the signed-in user's account menu above it, and the bottom bar below it once a page fills it. Both bars show from `md` up.",
      },
    },
  },
} satisfies Meta<typeof AppShellBars>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: {
    docs: { description: { story: "A page that fills neither bar: the top bar holds only the account menu." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Account menu, Rick Doe" })).toBeVisible();
    await expect(canvas.queryByRole("region", { name: "Pinned airports and abnormal situations" })).toBeNull();
  },
};

export const WithABottomBar: Story = {
  decorators: [withPinnedAirports],
  beforeEach: pinning(flight.airports.map(pinnedSnapshot)),
  parameters: { docs: { description: { story: "The flight page fills the bottom bar." } } },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByRole("region", { name: "Pinned airports and abnormal situations" }),
    ).toBeVisible();
  },
  args: {
    children: (
      <>
        {OUTLET}
        <ShellSlotPortal slot={ShellSlot.BottomBar}>
          <FlightBottomBar
            flight={flight}
            canDeclareEmergency={false}
            canReportDiversion={false}
            onDeclareEmergency={() => {}}
            onReportDiversion={() => {}}
          />
        </ShellSlotPortal>
      </>
    ),
  },
};
