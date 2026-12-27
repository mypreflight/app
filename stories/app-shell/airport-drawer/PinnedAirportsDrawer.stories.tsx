import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React, { type ReactNode, useMemo, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { type AuthContextType, UseAuth } from "~/app-state/useAuth";
import { PinnedAirportsDrawer } from "~/features/airport/components/Drawer/PinnedAirportsDrawer";
import { AirportBriefingsProvider } from "~/features/airport/hooks/useAirportBriefings";
import { PinnedAirportsProvider } from "~/features/airport/hooks/usePinnedAirports";
import { CurrentFlightProvider } from "~/features/flight/hooks/useCurrentFlight";
import { PINNED_FLIGHTS_KEY, usePinCurrentFlightAirports } from "~/features/flight/hooks/usePinCurrentFlightAirports";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import type { PinnedFlight } from "~/features/flight/model/pinnedAirports.model";
import { type User, UserRole } from "~/features/user/model/user.model";
import { airportBriefingApi } from "../../fixtures/airportBriefing";
import { gander, libraryAirports, orly, pinnedSnapshot } from "../../fixtures/airportsLibrary";
import { flightFixture } from "../../fixtures/flights";
import { frankfurt } from "../../fixtures/frankfurt";
import { type ServiceStubs, withApi } from "../../support/api";
import { pinning, storedPins } from "../../support/pins";

const PILOT_ID = "e0370973-b095-4180-8bf0-ab96e224bcd2";
const PREVIOUS_FLIGHT_ID = "5b0f1d8e-2c4a-4e7b-9f3d-8a6c1e2b4d70";
const flight = flightFixture({ status: FlightStatus.InCruise });
const closedFlight = flightFixture({ status: FlightStatus.Closed });
const [boston, philadelphia, kennedy] = flight.airports;

function servedFor(shown: Flight): ServiceStubs {
  return { ...airportBriefingApi(shown.airports), flightService: { fetchById: async () => shown } };
}

function barTabs(canvasElement: HTMLElement): string[] {
  const bar = within(canvasElement).queryByRole("navigation", { name: "Pinned airports" });

  return bar === null
    ? []
    : within(bar)
        .getAllByRole("button")
        .map((tab) => tab.getAttribute("aria-label")?.replace("Open the briefing for ", "").split(",")[0] ?? "");
}

function barTab(canvasElement: HTMLElement, iataCode: string): HTMLElement {
  return within(canvasElement).getByRole("button", { name: new RegExp(`^Open the briefing for ${iataCode},`) });
}

function sheetTab(canvasElement: HTMLElement, iataCode: string): HTMLElement {
  return within(canvasElement).getByRole("tab", { name: new RegExp(`^${iataCode},`) });
}

const rememberPinnedFlights = (records: PinnedFlight[]) => {
  const stored = window.localStorage.getItem(PINNED_FLIGHTS_KEY);
  window.localStorage.setItem(PINNED_FLIGHTS_KEY, JSON.stringify(records));

  return () => {
    if (stored === null) {
      window.localStorage.removeItem(PINNED_FLIGHTS_KEY);
    } else {
      window.localStorage.setItem(PINNED_FLIGHTS_KEY, stored);
    }
  };
};

type ShellFrameProps = {
  children: ReactNode;
};

function ShellFrame({ children }: ShellFrameProps) {
  return (
    <div className="flex h-[46rem]">
      <nav
        aria-label="Side menu"
        className="flex w-64 shrink-0 items-start justify-center pt-4 text-sm text-gray-500 dark:text-gray-400"
      >
        Side menu
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="h-13 shrink-0" />
        <main className="flex flex-1 items-center justify-center rounded-2xl border border-gray-200 bg-gray-100 text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
          Page
        </main>
        {children}
      </div>
    </div>
  );
}

type PinsTheCurrentFlightProps = {
  children: ReactNode;
};

function PinsTheCurrentFlight({ children }: PinsTheCurrentFlightProps) {
  usePinCurrentFlightAirports();

  return children;
}

type PilotClosingTheFlightProps = {
  children: ReactNode;
};

function PilotClosingTheFlight({ children }: PilotClosingTheFlightProps) {
  const [currentFlightId, setCurrentFlightId] = useState<string | null>(flight.id);
  const auth = useMemo(
    () =>
      ({
        user: { id: PILOT_ID, role: UserRole.CabinCrew, currentFlightId, name: "Rick Doe" } as User,
        isLoading: false,
      }) as AuthContextType,
    [currentFlightId],
  );

  return (
    <UseAuth.Provider value={auth}>
      {children}
      <button type="button" onClick={() => setCurrentFlightId(null)} className="mt-4 text-sm underline">
        Close AA4912
      </button>
    </UseAuth.Provider>
  );
}

const PILOT = {
  user: {
    id: PILOT_ID,
    role: UserRole.CabinCrew,
    currentFlightId: flight.id,
    name: "Rick Doe",
    email: "cabin-crew@example.com",
  } as User,
  isLoading: false,
} as AuthContextType;

const servingTheFlight = withApi(servedFor(flight));
const servingTheClosedFlight = withApi(servedFor(closedFlight));

const pilotShell: Decorator = (Story, context) => {
  const { flightClosed = false, pilotClosesTheFlight = false, pinsTheCurrentFlight = false } = context.parameters;
  const shell = (
    <PinnedAirportsProvider>
      <CurrentFlightProvider>
        <AirportBriefingsProvider>
          <ShellFrame>
            {pinsTheCurrentFlight ? (
              <PinsTheCurrentFlight>
                <Story />
              </PinsTheCurrentFlight>
            ) : (
              <Story />
            )}
          </ShellFrame>
        </AirportBriefingsProvider>
      </CurrentFlightProvider>
    </PinnedAirportsProvider>
  );
  const signedIn = pilotClosesTheFlight ? (
    <PilotClosingTheFlight>{shell}</PilotClosingTheFlight>
  ) : (
    <UseAuth.Provider value={PILOT}>{shell}</UseAuth.Provider>
  );

  return (flightClosed ? servingTheClosedFlight : servingTheFlight)(() => signedIn, context);
};

const meta = {
  title: "App shell/Airport drawer/Drawer",
  component: PinnedAirportsDrawer,
  decorators: [pilotShell],
  beforeEach: pinning([frankfurt, philadelphia, boston, kennedy].map(pinnedSnapshot)),
  args: { actionsRef: undefined },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: `
A pilot's pinned airports, at the foot of every page from \`md\` up (\`AppShellBars\` renders it for cabin crew in
place of \`AppBottomBar\`). The flight's own airports come first, in the order departure, destination, alternates,
ETOPS, each with its role; the pilot's other pins follow without one. The page's own bottom bar content (the flight
page's Declare emergency and Report diversion) sits at the end of the row through \`ShellSlot.BottomBar\`.

Choosing an airport raises a sheet over the page: the cards become the sheet's tabs, the chosen one joined to it,
and the sheet shows the airport's weather read out with the raw METAR and TAF, its ATIS with the runways in use and
the wind on each, its NOTAMs and a map of its runways, terminals, stands and gates. Every pinned airport's data is
loaded in the background (\`AirportBriefingsProvider\`), the weather again every minute, so the sheet opens with it.
The sheet is a modal dialog across the whole window, over the side menu and top bar, which it dims like the side
panel's documents. Its tabs stay where the cards were in the row, and the room to their left holds the way to every
airport in the Airports library. Escape, the close button, the open tab, the dimmed window and leaving the page close
it, and focus returns to the card it opened from.
`,
      },
    },
  },
} satisfies Meta<typeof PinnedAirportsDrawer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "AA4912 in cruise, with Frankfurt pinned before the flight's own airports: Boston, Philadelphia and New York JFK lead with their roles, Frankfurt follows.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(barTabs(canvasElement)).toEqual(["BOS", "PHL", "JFK", "FRA"]);
    await expect(barTab(canvasElement, "BOS")).toHaveAccessibleName(
      "Open the briefing for BOS, Boston Logan Intl, Departure",
    );
    await expect(barTab(canvasElement, "FRA")).toHaveAccessibleName("Open the briefing for FRA, Frankfurt am Main");
    await expect(within(canvasElement).queryByRole("dialog")).toBeNull();
  },
};

export const Open: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot opens Frankfurt: its weather, both ATIS with the runways they put in use, its NOTAM and its map, all loaded before the sheet opened.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(barTab(canvasElement, "FRA"));

    const sheet = await canvas.findByRole("dialog", { name: "Frankfurt, Germany" });
    await expect(sheetTab(canvasElement, "FRA")).toHaveAttribute("aria-selected", "true");
    await waitFor(() => expect(sheetTab(canvasElement, "FRA")).toHaveFocus());
    await expect(sheet.matches(":modal")).toBe(true);
    await expect(within(sheet).getByRole("link", { name: "All airports in the Airports library" })).toHaveAttribute(
      "href",
      "/airports-library",
    );
    await waitFor(() => expect(within(sheet).getByText(/^EDDF \d{6}Z 24008KT/)).toBeVisible(), { timeout: 5000 });
    await expect(within(sheet).getByText("A2841/26")).toBeVisible();
    await expect(within(sheet).getByRole("link", { name: "Open in Airports library" })).toHaveAttribute(
      "href",
      `/airports-library/${frankfurt.id}`,
    );
  },
};

export const TabsStayInPlace: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The sheet spans the window, but its tabs open where the cards were in the row, and the side menu's room holds the way to the Airports library.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fromTheRow = barTab(canvasElement, "BOS").getBoundingClientRect().left;
    await userEvent.click(barTab(canvasElement, "BOS"));
    const sheet = await canvas.findByRole("dialog");

    await waitFor(() =>
      expect(Math.abs(sheetTab(canvasElement, "BOS").getBoundingClientRect().left - fromTheRow)).toBeLessThan(1),
    );
    await expect(sheet.getBoundingClientRect().width).toBe(window.innerWidth);
    const library = within(sheet).getByRole("link", { name: "All airports in the Airports library" });
    await expect(library.getBoundingClientRect().right).toBeLessThan(fromTheRow);
    await expect(library).toHaveTextContent("All airports");
  },
};

export const SwitchingAirports: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "With Frankfurt open, the pilot picks Boston from the tabs, then moves back with the arrow keys; the sheet stays up and only its content changes.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(barTab(canvasElement, "FRA"));
    await canvas.findByRole("dialog", { name: "Frankfurt, Germany" });

    await userEvent.click(sheetTab(canvasElement, "BOS"));
    await expect(await canvas.findByRole("dialog", { name: /^Boston,/ })).toBeVisible();
    await expect(sheetTab(canvasElement, "BOS")).toHaveAttribute("aria-selected", "true");
    await expect(sheetTab(canvasElement, "FRA")).toHaveAttribute("aria-selected", "false");

    await userEvent.keyboard("{End}");
    await expect(await canvas.findByRole("dialog", { name: "Frankfurt, Germany" })).toBeVisible();
    await userEvent.keyboard("{ArrowRight}");
    await expect(await canvas.findByRole("dialog", { name: /^Boston,/ })).toBeVisible();
  },
};

export const ClosingWithEscape: Story = {
  parameters: {
    docs: {
      description: {
        story: "Escape lowers the sheet and puts focus back on the card it opened from.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(barTab(canvasElement, "PHL"));
    await canvas.findByRole("dialog");

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(canvas.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(barTab(canvasElement, "PHL")).toHaveFocus());
  },
};

export const FiltersOverTheSheet: Story = {
  parameters: {
    docs: {
      description: {
        story: "The Filters open above the sheet. Escape closes the panel first and leaves the sheet open.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(barTab(canvasElement, "FRA"));
    const sheet = await canvas.findByRole("dialog");
    const trigger = await within(sheet).findByRole("button", { name: "Filters" });
    await userEvent.click(trigger);
    const panel = await within(sheet).findByRole("dialog", { name: "Filters" });
    await userEvent.click(within(panel).getByRole("checkbox", { name: "Terminals" }));
    await expect(within(panel).getByRole("checkbox", { name: "Terminals" })).not.toBeChecked();

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(within(sheet).queryByRole("dialog", { name: "Filters" })).toBeNull());
    await expect(sheet).toBeVisible();
    await expect(trigger).toHaveFocus();
  },
};

export const ClosingFromTheOpenTab: Story = {
  parameters: {
    docs: { description: { story: "Choosing the open airport's tab again lowers the sheet, like the close button." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(barTab(canvasElement, "JFK"));
    await canvas.findByRole("dialog");

    await userEvent.click(sheetTab(canvasElement, "JFK"));

    await waitFor(() => expect(canvas.queryByRole("dialog")).toBeNull());
  },
};

export const UnpinningTheOpenAirport: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot unpins Philadelphia from its sheet: it leaves the tabs and the pins, and JFK opens in its place.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(barTab(canvasElement, "PHL"));
    const sheet = await canvas.findByRole("dialog", { name: /^Philadelphia,/ });

    await userEvent.click(within(sheet).getByRole("button", { name: "Unpin PHL" }));

    await expect(await canvas.findByRole("dialog", { name: /^New York,/ })).toBeVisible();
    await waitFor(() => expect(sheetTab(canvasElement, "JFK")).toHaveFocus());
    await expect(canvas.queryByRole("tab", { name: /^PHL,/ })).toBeNull();
    await expect(storedPins().map(({ iataCode }) => iataCode)).not.toContain("PHL");
  },
};

export const NothingPinned: Story = {
  beforeEach: pinning([]),
  parameters: {
    docs: { description: { story: "The pilot unpinned everything: the row is empty and takes no room." } },
  },
  play: async ({ canvasElement }) => {
    await expect(barTabs(canvasElement)).toEqual([]);
  },
};

export const MorePinsThanRoom: Story = {
  beforeEach: pinning([boston, philadelphia, kennedy, frankfurt, gander, orly, ...libraryAirports].map(pinnedSnapshot)),
  parameters: {
    docs: { description: { story: "More pins than the row holds: it scrolls sideways." } },
  },
  play: async ({ canvasElement }) => {
    const row = within(canvasElement).getByRole("navigation", { name: "Pinned airports" }).querySelector("ul");
    await expect(row).not.toBeNull();
    await expect(row?.scrollWidth ?? 0).toBeGreaterThan(row?.clientWidth ?? 0);
  },
};

export const PinsTheCurrentFlightsAirports: Story = {
  beforeEach: () => {
    const unpin = pinning([pinnedSnapshot(frankfurt)])();
    const restore = rememberPinnedFlights([]);

    return () => {
      unpin();
      restore();
    };
  },
  parameters: {
    pinsTheCurrentFlight: true,
    docs: {
      description: {
        story:
          "The pilot checked in for AA4912 with only Frankfurt pinned: the flight's airports are pinned after it and lead the row. Unpinning Boston keeps it unpinned, because the flight's airports are pinned only once.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["FRA", "BOS", "PHL", "JFK"]));
    await expect(barTabs(canvasElement)).toEqual(["BOS", "PHL", "JFK", "FRA"]);
    await expect(JSON.parse(window.localStorage.getItem(PINNED_FLIGHTS_KEY) ?? "[]")).toEqual([
      { flightId: flight.id, airportIds: [boston.id, philadelphia.id, kennedy.id] },
    ]);

    await userEvent.click(barTab(canvasElement, "BOS"));
    await userEvent.click(within(await canvas.findByRole("dialog")).getByRole("button", { name: "Unpin BOS" }));
    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(barTabs(canvasElement)).toEqual(["PHL", "JFK", "FRA"]));
    await new Promise((resolve) => setTimeout(resolve, 200));
    await expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["FRA", "PHL", "JFK"]);
  },
};

export const UnpinsTheAirportsWhenTheFlightCloses: Story = {
  beforeEach: () => {
    const unpin = pinning([pinnedSnapshot(frankfurt)])();
    const restore = rememberPinnedFlights([]);

    return () => {
      unpin();
      restore();
    };
  },
  parameters: {
    pinsTheCurrentFlight: true,
    pilotClosesTheFlight: true,
    docs: {
      description: {
        story:
          "The pilot checks in for AA4912 with Frankfurt pinned, unpins JFK during the flight and then closes it. Boston and Philadelphia are unpinned with the flight, JFK stays unpinned, and Frankfurt stays.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() => expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["FRA", "BOS", "PHL", "JFK"]));
    await userEvent.click(barTab(canvasElement, "JFK"));
    await userEvent.click(within(await canvas.findByRole("dialog")).getByRole("button", { name: "Unpin JFK" }));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(barTabs(canvasElement)).toEqual(["BOS", "PHL", "FRA"]));

    await userEvent.click(canvas.getByRole("button", { name: "Close AA4912" }));

    await waitFor(() => expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["FRA"]));
    await expect(barTabs(canvasElement)).toEqual(["FRA"]);
    await expect(JSON.parse(window.localStorage.getItem(PINNED_FLIGHTS_KEY) ?? "[]")).toEqual([]);
  },
};

export const UnpinsTheAirportsOfAFlightClosedElsewhere: Story = {
  beforeEach: () => {
    const unpin = pinning([frankfurt, boston, philadelphia, kennedy].map(pinnedSnapshot))();
    const restore = rememberPinnedFlights([
      { flightId: flight.id, airportIds: [boston.id, philadelphia.id, kennedy.id] },
    ]);

    return () => {
      unpin();
      restore();
    };
  },
  parameters: {
    pinsTheCurrentFlight: true,
    flightClosed: true,
    docs: {
      description: {
        story:
          "The pilot opens the app after AA4912 was closed, while their account still names it as their flight. Its status says it ended, so Boston, Philadelphia and JFK, pinned for it, are unpinned, and Frankfurt, which the pilot pinned before the flight, stays.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["FRA"]));
    await expect(barTabs(canvasElement)).toEqual(["FRA"]);
    await expect(JSON.parse(window.localStorage.getItem(PINNED_FLIGHTS_KEY) ?? "[]")).toEqual([]);
  },
};

export const KeepsTheAirportTheNextFlightLeavesFrom: Story = {
  beforeEach: () => {
    const unpin = pinning([frankfurt, boston].map(pinnedSnapshot))();
    const restore = rememberPinnedFlights([{ flightId: PREVIOUS_FLIGHT_ID, airportIds: [frankfurt.id, boston.id] }]);

    return () => {
      unpin();
      restore();
    };
  },
  parameters: {
    pinsTheCurrentFlight: true,
    docs: {
      description: {
        story:
          "The pilot's last flight, from Frankfurt to Boston, pinned both. Checking in for AA4912 from Boston unpins Frankfurt, keeps Boston, now pinned for AA4912, and pins Philadelphia and JFK.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["BOS", "PHL", "JFK"]));
    await expect(barTabs(canvasElement)).toEqual(["BOS", "PHL", "JFK"]);
    await expect(JSON.parse(window.localStorage.getItem(PINNED_FLIGHTS_KEY) ?? "[]")).toEqual([
      { flightId: flight.id, airportIds: [boston.id, philadelphia.id, kennedy.id] },
    ]);
  },
};
