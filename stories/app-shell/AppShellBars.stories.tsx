import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, userEvent, within } from "storybook/test";
import { type AuthContextType, UseAuth } from "~/app-state/useAuth";
import { ShellSlot, ShellSlotPortal, ShellSlotsProvider } from "~/app-state/useShellSlots";
import { AirportBriefingsProvider } from "~/features/airport/hooks/useAirportBriefings";
import { PinnedAirportsProvider } from "~/features/airport/hooks/usePinnedAirports";
import { FlightBottomBar } from "~/features/flight/components/Briefing/FlightBottomBar";
import { CurrentFlightProvider } from "~/features/flight/hooks/useCurrentFlight";
import { type User, UserRole } from "~/features/user/model/user.model";
import { AppShellBars } from "~/shared/ui/Shell/AppShellBars";
import { airportBriefingApi } from "../fixtures/airportBriefing";
import { pinnedSnapshot } from "../fixtures/airportsLibrary";
import { flightFixture } from "../fixtures/flights";
import { withApi } from "../support/api";
import { signedInAs } from "../support/auth";
import { pinning } from "../support/pins";

const PILOT_ID = "e0370973-b095-4180-8bf0-ab96e224bcd2";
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
    await expect(canvas.queryByRole("region", { name: "Abnormal situations" })).toBeNull();
  },
};

const FLIGHT_PAGE = (
  <>
    {OUTLET}
    <ShellSlotPortal slot={ShellSlot.BottomBar}>
      <FlightBottomBar
        canDeclareEmergency={false}
        canReportDiversion={false}
        onDeclareEmergency={() => {}}
        onReportDiversion={() => {}}
      />
    </ShellSlotPortal>
  </>
);

export const WithABottomBar: Story = {
  parameters: { docs: { description: { story: "Operations on a page that fills the bottom bar." } } },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByRole("region", { name: "Abnormal situations" })).toBeVisible();
    await expect(within(canvasElement).queryByRole("navigation", { name: "Pinned airports" })).toBeNull();
  },
  args: { children: FLIGHT_PAGE },
};

const pilotProviders: Decorator = (Story) => (
  <PinnedAirportsProvider>
    <CurrentFlightProvider>
      <AirportBriefingsProvider>
        <Story />
      </AirportBriefingsProvider>
    </CurrentFlightProvider>
  </PinnedAirportsProvider>
);

export const ForAPilot: Story = {
  decorators: [
    pilotProviders,
    signedInAs(UserRole.CabinCrew, PILOT_ID, flight.id),
    withApi({ ...airportBriefingApi(flight.airports), flightService: { fetchById: async () => flight } }),
  ],
  beforeEach: pinning(flight.airports.map(pinnedSnapshot)),
  parameters: {
    docs: {
      description: {
        story:
          "A pilot gets the pinned airports drawer in place of the bottom bar, and the page's bottom bar content at the end of its row. Opening an airport raises a modal sheet over the whole window, and that content waits, hidden, until it closes.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const actions = await canvas.findByRole("region", { name: "Abnormal situations" });
    await expect(
      within(canvas.getByRole("navigation", { name: "Pinned airports" })).getAllByRole("button"),
    ).toHaveLength(3);

    await userEvent.click(canvas.getByRole("button", { name: /^Open the briefing for BOS,/ }));

    const sheet = await canvas.findByRole("dialog");
    await expect(sheet.matches(":modal")).toBe(true);
    await expect(actions.closest("[inert]")).not.toBeNull();
  },
  args: { children: FLIGHT_PAGE },
};
