import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React, { type ReactNode, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { ShellSlotsProvider } from "~/app-state/useShellSlots";
import { SidebarProvider } from "~/app-state/useSidebar";
import { PinnedAirportsProvider } from "~/features/airport/hooks/usePinnedAirports";
import { PendingChangeRequestsProvider } from "~/features/change-request/hooks/usePendingChangeRequests";
import { PendingDelaysProvider } from "~/features/delay/hooks/usePendingDelays";
import { DelayReasonCode, DelayReportStatus, DelayRequest } from "~/features/delay/model/delay.model";
import { CurrentFlightProvider } from "~/features/flight/hooks/useCurrentFlight";
import { PostcardsProvider } from "~/features/postcard/hooks/usePostcards";
import { type MyPostcard, PostcardStatus } from "~/features/postcard/model/postcard.model";
import { UserRole } from "~/features/user/model/user.model";
import { Sidebar } from "~/shared/ui/Sidebar/Sidebar";
import { crewProposal, gsxProposal } from "../fixtures/changeRequests";
import { withApi } from "../support/api";
import { signedInAs } from "../support/auth";

const SIDEBAR_COLLAPSED = "sidebar-collapsed";
const PINNED_AIRPORTS = "pinnedAirports";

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
              <SidebarProvider>
                <ShellSlotsProvider>
                  <div className="flex h-[52rem] rounded-2xl bg-white dark:bg-gray-900">{children}</div>
                </ShellSlotsProvider>
              </SidebarProvider>
            </PostcardsProvider>
          </PendingChangeRequestsProvider>
        </PendingDelaysProvider>
      </PinnedAirportsProvider>
    </CurrentFlightProvider>
  );
}

type OnPageProps = {
  path: string;
  children: ReactNode;
};

function OnPage({ path, children }: OnPageProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [arrived, setArrived] = useState(false);

  if (!arrived && pathname === path) {
    setArrived(true);
  }

  useEffect(() => {
    if (!arrived) {
      navigate(path, { replace: true });
    }
  }, [arrived, navigate, path]);

  return arrived || pathname === path ? children : null;
}

function onPage(path: string): Decorator {
  return (Story) => (
    <OnPage path={path}>
      <Story />
    </OnPage>
  );
}

function navigation(canvasElement: HTMLElement) {
  return within(within(canvasElement).getByRole("navigation"));
}

function sectionLabels(canvasElement: HTMLElement): (string | null)[] {
  return Array.from(within(canvasElement).getByRole("navigation").children, (section) =>
    section.firstElementChild?.tagName === "SPAN" ? section.firstElementChild.textContent : null,
  );
}

function linkTargets(canvasElement: HTMLElement): Record<string, string | null> {
  return Object.fromEntries(
    navigation(canvasElement)
      .getAllByRole("link")
      .map((link) => [link.querySelector("span")?.textContent ?? "", link.getAttribute("href")]),
  );
}

async function selected(canvasElement: HTMLElement, name: string | RegExp) {
  const link = await navigation(canvasElement).findByRole("link", { name, current: "page" });
  const current = navigation(canvasElement).getAllByRole("link", { current: "page" });

  await expect(current).toHaveLength(1);
  await expect(current[0]).toBe(link);

  return link;
}

async function counted(canvasElement: HTMLElement, label: string, count: number) {
  const link = navigation(canvasElement).getByRole("link", { name: new RegExp(`^${label}`) });

  await waitFor(() => expect(within(link).getByText(String(count))).toBeVisible());
}

const meta = {
  title: "App shell/Sidebar",
  component: Sidebar,
  decorators: [
    withApi({
      delayService: { list: async () => [pendingDelay(1), pendingDelay(2), pendingDelay(3)] },
      changeRequestService: { fetchAll: async () => [gsxProposal, crewProposal] },
      myPostcardService: { fetchMine: async () => ({ postcards: [NEW_POSTCARD], total: 1 }) },
    }),
  ],
  render: () => (
    <InTheApp>
      <Sidebar />
    </InTheApp>
  ),
  beforeEach: () => {
    const stored = [SIDEBAR_COLLAPSED, PINNED_AIRPORTS].map((key) => [key, window.localStorage.getItem(key)] as const);
    for (const [key] of stored) {
      window.localStorage.removeItem(key);
    }

    return () => {
      for (const [key, value] of stored) {
        if (value === null) {
          window.localStorage.removeItem(key);
        } else {
          window.localStorage.setItem(key, value);
        }
      }
    };
  },
  parameters: {
    docs: {
      story: { inline: false, iframeHeight: 860 },
      description: {
        component:
          "The navigation menu down the left of every signed-in page, from `md` up; phones get the bottom bar instead. Under the logo and the UTC clock it lists what the signed-in role can reach, grouped in sections, and marks the page open now. A pilot gets Home, their current flight, their postcards, the libraries and their history, plus the airports they pinned; Operations get planning, the flights they manage, airports, operators and the resources behind them; an Admin gets the review queue. Counts of what waits for them sit on the links: new postcards for a pilot, delay reports and data changes to review for Operations. The tab on its edge hides the menu and brings it back, and the choice is remembered.",
      },
    },
  },
} satisfies Meta<typeof Sidebar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CabinCrew: Story = {
  decorators: [signedInAs(UserRole.CabinCrew)],
  parameters: {
    docs: {
      description: {
        story:
          "A pilot on the dashboard with no flight in progress and one postcard they haven't looked at yet. Following a link marks it as the page open now.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const home = await selected(canvasElement, "Home");
    const nav = navigation(canvasElement);

    await expect(sectionLabels(canvasElement)).toEqual([null, "Current flight", "Collection", "Library", "History"]);
    await expect(linkTargets(canvasElement)).toEqual({
      Home: "/",
      Postcards: "/my-postcards",
      "Airports library": "/airports-library",
      "Aircraft history": "/aircraft-history",
      Statistics: "/stats",
      "Flight history": "/flight-history",
      "Travel log": "/travels",
      Rotations: "/rotations",
    });
    await expect(nav.getByText("No current flight")).toBeVisible();
    await counted(canvasElement, "Postcards", 1);

    await userEvent.click(nav.getByRole("link", { name: "Statistics" }));

    await selected(canvasElement, "Statistics");
    await expect(home).not.toHaveAttribute("aria-current");
  },
};

export const CabinCrewWithPinnedAirports: Story = {
  decorators: [signedInAs(UserRole.CabinCrew), onPage("/airports-library/60be9e2c-c8b0-48d5-9a90-168b6786af91")],
  beforeEach: () => {
    window.localStorage.setItem(
      PINNED_AIRPORTS,
      JSON.stringify([
        {
          id: "60be9e2c-c8b0-48d5-9a90-168b6786af91",
          iataCode: "FRA",
          icaoCode: "EDDF",
          name: "Frankfurt am Main Airport",
          city: { id: "frankfurt", name: "Frankfurt" },
          country: { code: "DE", name: "Germany" },
          shape: null,
        },
        {
          id: "3c721cc6-c653-4fad-be43-dc9d6a149383",
          iataCode: "JFK",
          icaoCode: "KJFK",
          name: "John F Kennedy Intl",
          city: { id: "new-york", name: "New York" },
          country: { code: "US", name: "United States of America" },
          shape: null,
        },
      ]),
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          "A pilot who pinned Frankfurt and New York JFK from the airports library, reading Frankfurt now: the pinned airports get their own section at the foot of the menu, and Frankfurt is marked as the page open, not the library.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const frankfurt = await selected(canvasElement, /^FRA/);

    await expect(sectionLabels(canvasElement).at(-1)).toBe("Pinned");
    await expect(frankfurt).toHaveAttribute("href", "/airports-library/60be9e2c-c8b0-48d5-9a90-168b6786af91");
    await expect(navigation(canvasElement).getByRole("link", { name: /^JFK/ })).toHaveAttribute(
      "href",
      "/airports-library/3c721cc6-c653-4fad-be43-dc9d6a149383",
    );
    await expect(navigation(canvasElement).getByRole("link", { name: "Airports library" })).not.toHaveAttribute(
      "aria-current",
    );
  },
};

export const Operations: Story = {
  decorators: [signedInAs(UserRole.Operations), onPage("/delays")],
  parameters: {
    docs: {
      description: {
        story:
          "Operations on the delay reviews, with three delay reports and two data changes waiting for a decision. Their Flight history is the finished flights, not a pilot's own. Following Airports marks it as the page open now.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await selected(canvasElement, /^Delay reviews/);
    const nav = navigation(canvasElement);

    await expect(sectionLabels(canvasElement)).toEqual(["Planning", "Management", "Area", "Resources"]);
    await expect(linkTargets(canvasElement)).toEqual({
      "Flight plans": "/flights",
      "Current flights": "/current-flights",
      "Delay reviews": "/delays",
      "Data changes": "/data-changes",
      "Flight history": "/finished-flights",
      Airports: "/airports",
      Operators: "/operators",
      "Cabin layouts": "/cabin-layouts",
      "Cargo holds": "/cargo-holds",
      Postcards: "/postcards",
    });
    await counted(canvasElement, "Delay reviews", 3);
    await counted(canvasElement, "Data changes", 2);
    await expect(nav.queryByText("No current flight")).toBeNull();

    await userEvent.click(nav.getByRole("link", { name: "Airports" }));

    await selected(canvasElement, "Airports");
  },
};

export const Admin: Story = {
  decorators: [signedInAs(UserRole.Admin), onPage("/data-changes")],
  parameters: {
    docs: {
      description: {
        story: "An Admin on their landing page, the data change review queue, with two changes waiting.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await selected(canvasElement, /^Data changes/);

    await expect(sectionLabels(canvasElement)).toEqual(["Review"]);
    await expect(linkTargets(canvasElement)).toEqual({ "Data changes": "/data-changes" });
    await counted(canvasElement, "Data changes", 2);
  },
};

export const HiddenAndShown: Story = {
  decorators: [signedInAs(UserRole.CabinCrew)],
  parameters: {
    docs: {
      description: {
        story:
          "The tab on the menu's edge slides it away to give the page the room, and brings it back. While hidden, nothing in it can be reached.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const hide = canvas.getByRole("button", { name: "Hide menu" });
    const menu = canvas.getByRole("complementary");

    await expect(hide).toHaveAttribute("aria-expanded", "true");
    await expect(menu).not.toHaveAttribute("inert");

    await userEvent.click(hide);

    const show = canvas.getByRole("button", { name: "Show menu" });
    await expect(show).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toHaveAttribute("inert");
    await expect(window.localStorage.getItem(SIDEBAR_COLLAPSED)).toBe("true");

    await userEvent.click(show);

    await waitFor(() => expect(menu).not.toHaveAttribute("inert"));
    await expect(canvas.getByRole("button", { name: "Hide menu" })).toHaveAttribute("aria-expanded", "true");
  },
};
