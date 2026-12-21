import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { type ReactNode } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { ShellSlot, ShellSlotPortal, ShellSlotsProvider } from "~/app-state/useShellSlots";
import { SidebarProvider } from "~/app-state/useSidebar";
import { AdsbProvider } from "~/features/adsb/hooks/useAdsbData";
import { PinnedAirportsProvider } from "~/features/airport/hooks/usePinnedAirports";
import { PendingChangeRequestsProvider } from "~/features/change-request/hooks/usePendingChangeRequests";
import { PendingDelaysProvider } from "~/features/delay/hooks/usePendingDelays";
import { DelayReasonCode, DelayReportStatus, DelayRequest } from "~/features/delay/model/delay.model";
import { FlightRecords } from "~/features/flight/components/Briefing/FlightRecords";
import { FlightQuickStatus } from "~/features/flight/components/Dashboard/Tracking/Header/FlightQuickStatus";
import { CurrentFlightProvider } from "~/features/flight/hooks/useCurrentFlight";
import { NextFlightProvider } from "~/features/flight/hooks/useNextFlight";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { PostcardsProvider } from "~/features/postcard/hooks/usePostcards";
import { type MyPostcard, PostcardStatus } from "~/features/postcard/model/postcard.model";
import { UserRole } from "~/features/user/model/user.model";
import { AppShellBars } from "~/shared/ui/Shell/AppShellBars";
import { SideMenu } from "~/shared/ui/SideMenu/SideMenu";
import { kennedy, pinnedSnapshot } from "../../fixtures/airportsLibrary";
import { natApi, natCaptain, natFlight, natTrackedFlight, trackingMapView } from "../../fixtures/briefing";
import { crewProposal, gsxProposal } from "../../fixtures/changeRequests";
import { frankfurt } from "../../fixtures/frankfurt";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { onPage } from "../../support/navigation";
import { pinning } from "../../support/pins";

const SIDEBAR_COLLAPSED = "sidebar-collapsed";
const flight = natFlight(FlightStatus.InCruise);
flight.pilot = natCaptain;

function pendingDelay(index: number): DelayRequest {
  const createdAt = new Date(Date.now() - index * 60 * 60_000).toISOString();

  return new DelayRequest({
    id: `delay-request-${index}`,
    flightId: `flight-${index}`,
    totalDelayMinutes: 12,
    allocatedMinutes: 12,
    isReconciled: false,
    isSettled: false,
    createdAt,
    reports: [
      {
        id: `delay-report-${index}`,
        delayMinutes: 12,
        reasonCode: DelayReasonCode.AtcStartup,
        freeText: null,
        status: DelayReportStatus.Pending,
        reportedBy: { id: "fcf6f4bc-290d-43a9-843c-409cd47e143d", name: "Rick Doe" },
        decidedBy: null,
        rejectionReason: null,
        decidedAt: null,
        createdAt,
      },
    ],
  });
}

const FRANKFURT_LANDING = {
  landedAt: "2026-12-14T18:20:00.000Z",
  airport: { id: "eddf", icaoCode: "EDDF", name: "Frankfurt Rhein/Main", timezone: "Europe/Berlin" },
  flight: { id: "lh43", flightNumber: "LH43" },
};

const NEW_POSTCARD: MyPostcard = {
  id: "5d2a8f61-3c7e-4b90-a14d-9e6f2c8b0a37",
  city: { id: "frankfurt", name: "Frankfurt" },
  country: { code: "DE", name: "Germany" },
  imageUrl: "/postcards/frankfurt.jpg",
  width: 1536,
  height: 1024,
  status: PostcardStatus.Ready,
  awardedAt: "2026-12-14T18:20:00.000Z",
  seenAt: null,
  visits: 1,
  firstLanding: FRANKFURT_LANDING,
  landings: [FRANKFURT_LANDING],
};

type InTheAppProps = {
  children: ReactNode;
};

function InTheApp({ children }: InTheAppProps) {
  return (
    <CurrentFlightProvider>
      <PinnedAirportsProvider>
        <PendingDelaysProvider>
          <PendingChangeRequestsProvider>
            <PostcardsProvider>
              <NextFlightProvider>
                <SidebarProvider>
                  <ShellSlotsProvider>
                    <div className="flex h-[48rem] rounded-2xl bg-white dark:bg-gray-900">
                      {children}
                      <AppShellBars>
                        <div className="flex-1 rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-950" />
                      </AppShellBars>
                    </div>
                  </ShellSlotsProvider>
                </SidebarProvider>
              </NextFlightProvider>
            </PostcardsProvider>
          </PendingChangeRequestsProvider>
        </PendingDelaysProvider>
      </PinnedAirportsProvider>
    </CurrentFlightProvider>
  );
}

function rail(canvasElement: HTMLElement) {
  return within(within(canvasElement).getByRole("navigation", { name: "Places" }));
}

function panel(canvasElement: HTMLElement) {
  return canvasElement.querySelector<HTMLElement>("#side-menu-panel") as HTMLElement;
}

function topBar(canvasElement: HTMLElement) {
  return within(within(canvasElement).getByRole("banner"));
}

function panelLinks(canvasElement: HTMLElement) {
  return within(panel(canvasElement));
}

async function panelShows(canvasElement: HTMLElement, title: string) {
  await waitFor(() => expect(panel(canvasElement)).not.toHaveAttribute("inert"));
  await expect(within(panel(canvasElement)).getByRole("heading", { level: 2 })).toHaveTextContent(title);
}

async function panelHidden(canvasElement: HTMLElement) {
  await waitFor(() => expect(panel(canvasElement)).toHaveAttribute("inert"));
}

function railTargets(canvasElement: HTMLElement): Record<string, string | null> {
  return Object.fromEntries(
    rail(canvasElement)
      .getAllByRole("link")
      .map((link) => [link.lastElementChild?.textContent ?? "", link.getAttribute("href")]),
  );
}

const meta = {
  title: "App shell/Side menu/Menu",
  component: SideMenu,
  decorators: [
    withApi({
      delayService: { list: async () => [pendingDelay(1), pendingDelay(2), pendingDelay(3)] },
      changeRequestService: { fetchAll: async () => [gsxProposal, crewProposal] },
      myPostcardService: { fetchMine: async () => ({ postcards: [NEW_POSTCARD], total: 1 }) },
      rotationService: { fetchMine: async () => [] },
      flightService: {
        ...natApi.flightService,
        fetchById: async () => flight,
        fetchAllFlights: async () => ({ flights: [], totalCount: 0 }),
      },
    }),
  ],
  render: () => (
    <InTheApp>
      <SideMenu />
    </InTheApp>
  ),
  beforeEach: () => {
    const stored = window.localStorage.getItem(SIDEBAR_COLLAPSED);
    window.localStorage.removeItem(SIDEBAR_COLLAPSED);
    const unpin = pinning([])();

    return () => {
      unpin();
      if (stored === null) {
        window.localStorage.removeItem(SIDEBAR_COLLAPSED);
      } else {
        window.localStorage.setItem(SIDEBAR_COLLAPSED, stored);
      }
    };
  },
  parameters: {
    docs: {
      story: { inline: false, iframeHeight: 800 },
      description: {
        component: `
The menu down the left of every signed-in page from \`md\` up; phones keep the bottom tab bar. It is a rail of
places, each an icon over its name, and beside it a narrow panel listing what is inside the place the page belongs
to. A pilot's places are Home, their Flight (the one they are checked in for, or their next one), Airports, Logbook
and Postcards; Operations get Flights, Reviews, Census and Catalogue; an Admin
gets Reviews. A count on a place is work waiting there: new postcards, delay reports and data changes to review.

A place with a single page, such as Home or Postcards, has no panel, so the page takes the room. The flight's panel
is filled by the flight page itself (its views, documents, rotation and Cancel flight), and the flight page's
readings sit at the panel's foot. Choosing another place opens its main page and its panel; choosing the place the
page is in again hides or shows the panel, which the panel's own button also hides; while it is hidden, a button at
the start of the top bar shows it again. The choice is remembered. The rail ends in the UTC clock, and the account
menu sits in the top bar.
`,
      },
    },
  },
} satisfies Meta<typeof SideMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CabinCrewAtHome: Story = {
  decorators: [signedInAs(UserRole.CabinCrew)],
  parameters: {
    docs: {
      description: {
        story:
          "A pilot on the dashboard between flights with nothing ahead and one postcard they haven't opened. Home has no panel; the flight place lies dimmed and leads nowhere. Choosing Logbook opens Flight history with its panel.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const places = rail(canvasElement);

    await waitFor(() =>
      expect(railTargets(canvasElement)).toEqual({
        Home: "/",
        Airports: "/airports-library",
        Logbook: "/flight-history",
        Postcards: "/my-postcards",
      }),
    );
    await expect(places.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    await waitFor(() =>
      expect(places.getByText("Flight").closest("[aria-disabled]")).toHaveAttribute(
        "title",
        "No current or next flight",
      ),
    );
    await waitFor(() => expect(within(places.getByRole("link", { name: /Postcards/ })).getByText("1")).toBeVisible());
    await panelHidden(canvasElement);

    await userEvent.click(places.getByRole("link", { name: "Logbook" }));

    await panelShows(canvasElement, "Logbook");
    await expect(panelLinks(canvasElement).getByRole("link", { name: "Flight history" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(
      panelLinks(canvasElement)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Flight history", "Rotations", "Aircraft history", "Travel log", "Statistics"]);
  },
};

export const CabinCrewHidesThePanel: Story = {
  decorators: [signedInAs(UserRole.CabinCrew), onPage("/stats")],
  parameters: {
    docs: {
      description: {
        story:
          "A pilot reading their statistics hides the Logbook panel with the panel's own button, and the top bar offers to show it again; focus moves between the two buttons, so a keyboard stays where it was. Choosing Logbook again also shows and hides it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const logbook = rail(canvasElement).getByRole("link", { name: "Logbook" });

    await panelShows(canvasElement, "Logbook");
    await expect(panelLinks(canvasElement).getByRole("link", { name: "Statistics" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(logbook).toHaveAttribute("aria-expanded", "true");

    await expect(topBar(canvasElement).queryByRole("button", { name: "Show the menu" })).toBeNull();

    await userEvent.click(within(canvasElement).getByRole("button", { name: "Hide the menu" }));
    await panelHidden(canvasElement);
    await expect(logbook).toHaveAttribute("aria-expanded", "false");
    await expect(window.localStorage.getItem(SIDEBAR_COLLAPSED)).toBe("true");

    const show = topBar(canvasElement).getByRole("button", { name: "Show the menu" });
    await expect(show).toHaveFocus();
    await expect(show).toHaveAttribute("aria-expanded", "false");
    await expect(show).toHaveAttribute("aria-controls", "side-menu-panel");
    await userEvent.click(show);
    await panelShows(canvasElement, "Logbook");
    await expect(topBar(canvasElement).queryByRole("button", { name: "Show the menu" })).toBeNull();
    await expect(within(panel(canvasElement)).getByRole("button", { name: "Hide the menu" })).toHaveFocus();

    await userEvent.click(logbook);
    await panelHidden(canvasElement);

    await userEvent.click(logbook);
    await panelShows(canvasElement, "Logbook");

    await userEvent.click(logbook);
    await panelHidden(canvasElement);
  },
};

export const CabinCrewOpensAnotherPlaceWithThePanelHidden: Story = {
  decorators: [signedInAs(UserRole.CabinCrew)],
  beforeEach: () => {
    window.localStorage.setItem(SIDEBAR_COLLAPSED, "true");
  },
  parameters: {
    docs: {
      description: {
        story: "The pilot hid the panel earlier. Choosing another place with a panel brings it back with that place.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(rail(canvasElement).getByRole("link", { name: "Logbook" }));

    await panelShows(canvasElement, "Logbook");
  },
};

export const CabinCrewWithPinnedAirports: Story = {
  decorators: [signedInAs(UserRole.CabinCrew), onPage(`/airports-library/${frankfurt.id}`)],
  beforeEach: pinning([frankfurt, kennedy].map(pinnedSnapshot)),
  parameters: {
    docs: {
      description: {
        story:
          "A pilot who pinned Frankfurt and New York JFK, reading Frankfurt: the Airports panel lists the library and the pins, and marks Frankfurt rather than the library.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await panelShows(canvasElement, "Airports");
    const links = panelLinks(canvasElement);
    const pinned = within(links.getByRole("list", { name: "Pinned" }));

    await expect(pinned.getByRole("link", { name: /^FRA/ })).toHaveAttribute("aria-current", "page");
    await expect(pinned.getByRole("link", { name: /^JFK/ })).toHaveAttribute("href", `/airports-library/${kennedy.id}`);
    await expect(links.getByRole("link", { name: "Airports library" })).not.toHaveAttribute("aria-current");
  },
};

export const CabinCrewWithoutPinnedAirports: Story = {
  decorators: [signedInAs(UserRole.CabinCrew), onPage("/airports-library")],
  parameters: {
    docs: {
      description: { story: "With nothing pinned the Airports place is the library alone, so it opens no panel." },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(rail(canvasElement).getByRole("link", { name: "Airports" })).toHaveAttribute("aria-current", "page");
    await panelHidden(canvasElement);
  },
};

export const CabinCrewOnTheFlightPage: Story = {
  decorators: [signedInAs(UserRole.CabinCrew, natCaptain.id, flight.id), onPage(`/track/${flight.id}/tracking`)],
  render: () => (
    <InTheApp>
      <SideMenu />
      <TrackedFlightContext.Provider value={natTrackedFlight(flight)}>
        <AdsbProvider>
          <ShellSlotPortal slot={ShellSlot.MenuReadings}>
            <FlightQuickStatus />
          </ShellSlotPortal>
          <FlightRecords trackingView={trackingMapView(flight)} />
        </AdsbProvider>
      </TrackedFlightContext.Provider>
    </InTheApp>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "A pilot on the Tracking view of the flight they are checked in for. The Flight place is open, and its panel is what the flight page fills: Briefing and Tracking, the plan, on-board and records documents, Cancel flight, and at the foot the flight's readings.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const flightPlace = await rail(canvasElement).findByRole("link", { name: "Flight" });

    await expect(flightPlace).toHaveAttribute("href", `/track/${flight.id}`);
    await expect(flightPlace).toHaveAttribute("aria-current", "page");
    await panelShows(canvasElement, "Flight");
    const links = panelLinks(canvasElement);

    await expect(await links.findByRole("link", { name: "Tracking" })).toHaveAttribute("aria-current", "page");
    for (const group of ["Plan", "On board", "Records"]) {
      await expect(links.getByRole("list", { name: group })).toBeVisible();
    }
    await expect(links.getByRole("button", { name: "Cancel flight" })).toBeVisible();
    await expect(links.getByTitle("Live link to airline operations: Connected")).toHaveTextContent("AOC");
  },
};

export const Operations: Story = {
  decorators: [signedInAs(UserRole.Operations), onPage("/delays")],
  parameters: {
    docs: {
      description: {
        story:
          "Operations on the delay reviews, with three delay reports and two data changes waiting: Reviews counts all five, its panel counts each. Choosing Census opens Airports.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const places = rail(canvasElement);

    await expect(railTargets(canvasElement)).toEqual({
      Flights: "/flights",
      Reviews: "/delays",
      Census: "/airports",
      Catalogue: "/cabin-layouts",
    });
    await waitFor(() => expect(within(places.getByRole("link", { name: /Reviews/ })).getByText("5")).toBeVisible());
    await panelShows(canvasElement, "Reviews");
    await expect(panelLinks(canvasElement).getByRole("link", { name: /^Delay reviews/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(
      within(panelLinks(canvasElement).getByRole("link", { name: /^Data changes/ })).getByText("2"),
    ).toBeVisible();

    await userEvent.click(places.getByRole("link", { name: "Census" }));

    await panelShows(canvasElement, "Census");
    await expect(panelLinks(canvasElement).getByRole("link", { name: "Airports" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(panelLinks(canvasElement).getByRole("link", { name: "Operators" })).toHaveAttribute(
      "href",
      "/operators",
    );
  },
};

export const OperationsOnAFlight: Story = {
  decorators: [signedInAs(UserRole.Operations), onPage("/flights/0c5d1c9e-4b7e-4f3f-9a77-6a0e8f5d2b11/overview")],
  parameters: {
    docs: {
      description: {
        story: "Operations inside one flight's pages are still in Flights, with Flight plans marked.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await panelShows(canvasElement, "Flights");
    await expect(
      panelLinks(canvasElement)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("aria-current")]),
    ).toEqual([
      ["Flight plans", "page"],
      ["Current flights", null],
      ["Flight history", null],
    ]);
  },
};

export const Admin: Story = {
  decorators: [signedInAs(UserRole.Admin), onPage("/data-changes")],
  parameters: {
    docs: {
      description: {
        story: "An Admin has one place, the data changes waiting for review, so the rail stands alone.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const reviews = rail(canvasElement).getByRole("link", { name: /Reviews/ });

    await expect(railTargets(canvasElement)).toEqual({ Reviews: "/data-changes" });
    await expect(reviews).toHaveAttribute("aria-current", "page");
    await waitFor(() => expect(within(reviews).getByText("2")).toBeVisible());
    await panelHidden(canvasElement);
  },
};
