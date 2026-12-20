import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React, { type ReactNode, useMemo, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { type AuthContextType, UseAuth } from "~/app-state/useAuth";
import { FlightBottomBar } from "~/features/flight/components/Briefing/FlightBottomBar";
import { CurrentFlightProvider } from "~/features/flight/hooks/useCurrentFlight";
import { PINNED_FLIGHTS_KEY, usePinCurrentFlightAirports } from "~/features/flight/hooks/usePinCurrentFlightAirports";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import type { PinnedFlight } from "~/features/flight/model/pinnedAirports.model";
import { type User, UserRole } from "~/features/user/model/user.model";
import { gander, libraryAirports, orly, pinnedSnapshot } from "../../fixtures/airportsLibrary";
import { flightFixture } from "../../fixtures/flights";
import { frankfurt } from "../../fixtures/frankfurt";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { atWidth } from "../../support/frames";
import { pinning, storedPins, withPinnedAirports } from "../../support/pins";

const PILOT_ID = "e0370973-b095-4180-8bf0-ab96e224bcd2";
const flight = flightFixture({ status: FlightStatus.InCruise });
const closedFlight = flightFixture({ status: FlightStatus.Closed });
const PREVIOUS_FLIGHT_ID = "5b0f1d8e-2c4a-4e7b-9f3d-8a6c1e2b4d70";
const [boston, philadelphia, kennedy] = flight.airports;

function cards(canvasElement: HTMLElement): string[] {
  return within(within(canvasElement).getByRole("list", { name: "Pinned airports" }))
    .getAllByRole("listitem")
    .map((card) => card.querySelector("a")?.firstChild?.textContent ?? "");
}

function roleOf(canvasElement: HTMLElement, iataCode: string): string | null {
  const card = within(canvasElement)
    .getAllByRole("listitem")
    .find((item) => item.querySelector("a")?.firstChild?.textContent === iataCode);

  return card?.querySelector("[title]:not(button)")?.getAttribute("title") ?? null;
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

const meta = {
  title: "Current flight/Records/Bottom bar",
  component: FlightBottomBar,
  decorators: [withPinnedAirports, atWidth(1100)],
  beforeEach: pinning([frankfurt, philadelphia, boston, kennedy].map(pinnedSnapshot)),
  args: {
    flight,
    canDeclareEmergency: true,
    canReportDiversion: true,
    onDeclareEmergency: fn(),
    onReportDiversion: fn(),
  },
  parameters: {
    docs: {
      description: {
        component: `
What the flight page puts in the bottom bar from \`md\` up, on both views: the pilot's pinned airports as one row
of cards, and Declare emergency over Report diversion in a narrow column at the end. The flight's own airports come
first, in the order departure, destination, alternates, ETOPS, each with its role; the pilot's other pins follow
without one. A card leads to the airport in the Airports library, keeps its whole name however long, and swaps its
outline for an unpin button on hover or focus (always on a touch screen). The row scrolls sideways and fades at its
end when the cards don't fit. When a flight becomes the pilot's current one, its airports are pinned once
(\`usePinCurrentFlightAirports\`, from \`PilotLayout\`), so unpinning one keeps it unpinned, and once it closes or is
cancelled, the airports pinned for it are unpinned again. An airport the next flight uses stays, now pinned for that
flight, and so does any airport the pilot pinned themselves.
`,
      },
    },
  },
} satisfies Meta<typeof FlightBottomBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FlightAirportsFirst: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "AA4912 in cruise, with Frankfurt pinned before the flight's own airports: Boston, Philadelphia and New York JFK lead with their roles, Frankfurt follows.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(cards(canvasElement)).toEqual(["BOS", "PHL", "JFK", "FRA"]);
    await expect(roleOf(canvasElement, "BOS")).toBe("Departure");
    await expect(roleOf(canvasElement, "PHL")).toBe("Destination");
    await expect(roleOf(canvasElement, "JFK")).toBe("Destination alternate");
    await expect(roleOf(canvasElement, "FRA")).toBeNull();
    await expect(within(canvasElement).getByRole("link", { name: "BOS, Boston Logan Intl" })).toHaveAttribute(
      "href",
      `/airports-library/${boston.id}`,
    );
  },
};

export const Unpinning: Story = {
  parameters: {
    docs: { description: { story: "The pilot unpins Philadelphia from its card; it leaves the row and the pins." } },
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Unpin PHL" }));

    await expect(cards(canvasElement)).toEqual(["BOS", "JFK", "FRA"]);
    await expect(storedPins().map(({ iataCode }) => iataCode)).not.toContain("PHL");
  },
};

export const NothingPinned: Story = {
  beforeEach: pinning([]),
  parameters: {
    docs: { description: { story: "The pilot unpinned everything: the row says where pins come from." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Airports you pin show here.")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Airports library" })).toHaveAttribute("href", "/airports-library");
    await expect(canvas.getByRole("button", { name: "Declare emergency" })).toBeEnabled();
  },
};

export const MorePinsThanRoom: Story = {
  decorators: [atWidth(760)],
  beforeEach: pinning([boston, philadelphia, kennedy, frankfurt, gander, orly, ...libraryAirports].map(pinnedSnapshot)),
  parameters: {
    docs: {
      description: { story: "More pins than the bar holds: the row scrolls sideways and fades at its end." },
    },
  },
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole("list", { name: "Pinned airports" });
    await waitFor(() => expect(list.className).toContain("mask-image"));
    await expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
  },
};

export const BeforeOffBlock: Story = {
  args: { canDeclareEmergency: false, canReportDiversion: false },
  parameters: { docs: { description: { story: "Checked in: both actions wait for off-block." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Declare emergency" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Report diversion" })).toBeDisabled();
  },
};

export const ActionsStacked: Story = {
  parameters: {
    docs: { description: { story: "The two actions share one narrow column, one over the other." } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const declare = canvas.getByRole("button", { name: "Declare emergency" }).getBoundingClientRect();
    const report = canvas.getByRole("button", { name: "Report diversion" }).getBoundingClientRect();
    await expect(Math.round(declare.left)).toBe(Math.round(report.left));
    await expect(report.top).toBeGreaterThan(declare.bottom - 1);
    await userEvent.click(canvas.getByRole("button", { name: "Report diversion" }));
    await expect(args.onReportDiversion).toHaveBeenCalled();
  },
};

type PinsTheCurrentFlightProps = {
  shown: Flight;
};

function PinsTheCurrentFlight({ shown }: PinsTheCurrentFlightProps) {
  usePinCurrentFlightAirports();
  const flying = shown.status === FlightStatus.InCruise;

  return (
    <FlightBottomBar
      flight={shown}
      canDeclareEmergency={flying}
      canReportDiversion={flying}
      onDeclareEmergency={fn()}
      onReportDiversion={fn()}
    />
  );
}

const asCurrentFlight: Decorator = (Story) => (
  <CurrentFlightProvider>
    <Story />
  </CurrentFlightProvider>
);

export const PinsTheCurrentFlightsAirports: Story = {
  render: () => <PinsTheCurrentFlight shown={flight} />,
  decorators: [
    asCurrentFlight,
    signedInAs(UserRole.CabinCrew, PILOT_ID, flight.id),
    withApi({ flightService: { fetchById: async () => flight } }),
  ],
  beforeEach: () => {
    const unpin = pinning([pinnedSnapshot(frankfurt)])();
    const restore = rememberPinnedFlights([]);

    return () => {
      unpin();
      restore();
    };
  },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot checked in for AA4912 with only Frankfurt pinned: the flight's airports are pinned after it and lead the row. Unpinning Boston keeps it unpinned, because the flight's airports are pinned only once.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["FRA", "BOS", "PHL", "JFK"]));
    await expect(cards(canvasElement)).toEqual(["BOS", "PHL", "JFK", "FRA"]);
    await expect(JSON.parse(window.localStorage.getItem(PINNED_FLIGHTS_KEY) ?? "[]")).toEqual([
      { flightId: flight.id, airportIds: [boston.id, philadelphia.id, kennedy.id] },
    ]);

    await userEvent.click(within(canvasElement).getByRole("button", { name: "Unpin BOS" }));

    await expect(cards(canvasElement)).toEqual(["PHL", "JFK", "FRA"]);
    await new Promise((resolve) => setTimeout(resolve, 200));
    await expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["FRA", "PHL", "JFK"]);
  },
};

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

export const UnpinsTheAirportsWhenTheFlightCloses: Story = {
  render: () => <PinsTheCurrentFlight shown={flight} />,
  decorators: [
    asCurrentFlight,
    (Story) => (
      <PilotClosingTheFlight>
        <Story />
      </PilotClosingTheFlight>
    ),
    withApi({ flightService: { fetchById: async () => flight } }),
  ],
  beforeEach: () => {
    const unpin = pinning([pinnedSnapshot(frankfurt)])();
    const restore = rememberPinnedFlights([]);

    return () => {
      unpin();
      restore();
    };
  },
  parameters: {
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
    await userEvent.click(canvas.getByRole("button", { name: "Unpin JFK" }));
    await expect(cards(canvasElement)).toEqual(["BOS", "PHL", "FRA"]);

    await userEvent.click(canvas.getByRole("button", { name: "Close AA4912" }));

    await waitFor(() => expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["FRA"]));
    await expect(cards(canvasElement)).toEqual(["FRA"]);
    await expect(JSON.parse(window.localStorage.getItem(PINNED_FLIGHTS_KEY) ?? "[]")).toEqual([]);
  },
};

export const UnpinsTheAirportsOfAFlightClosedElsewhere: Story = {
  render: () => <PinsTheCurrentFlight shown={closedFlight} />,
  decorators: [
    asCurrentFlight,
    signedInAs(UserRole.CabinCrew, PILOT_ID, flight.id),
    withApi({ flightService: { fetchById: async () => closedFlight } }),
  ],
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
    docs: {
      description: {
        story:
          "The pilot opens the app after AA4912 was closed, while their account still names it as their flight. Its status says it ended, so Boston, Philadelphia and JFK, pinned for it, are unpinned, and Frankfurt, which the pilot pinned before the flight, stays.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["FRA"]));
    await expect(cards(canvasElement)).toEqual(["FRA"]);
    await expect(JSON.parse(window.localStorage.getItem(PINNED_FLIGHTS_KEY) ?? "[]")).toEqual([]);
  },
};

export const KeepsTheAirportTheNextFlightLeavesFrom: Story = {
  render: () => <PinsTheCurrentFlight shown={flight} />,
  decorators: [
    asCurrentFlight,
    signedInAs(UserRole.CabinCrew, PILOT_ID, flight.id),
    withApi({ flightService: { fetchById: async () => flight } }),
  ],
  beforeEach: () => {
    const unpin = pinning([frankfurt, boston].map(pinnedSnapshot))();
    const restore = rememberPinnedFlights([{ flightId: PREVIOUS_FLIGHT_ID, airportIds: [frankfurt.id, boston.id] }]);

    return () => {
      unpin();
      restore();
    };
  },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot's last flight, from Frankfurt to Boston, pinned both. Checking in for AA4912 from Boston unpins Frankfurt, keeps Boston, now pinned for AA4912, and pins Philadelphia and JFK.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["BOS", "PHL", "JFK"]));
    await expect(cards(canvasElement)).toEqual(["BOS", "PHL", "JFK"]);
    await expect(JSON.parse(window.localStorage.getItem(PINNED_FLIGHTS_KEY) ?? "[]")).toEqual([
      { flightId: flight.id, airportIds: [boston.id, philadelphia.id, kennedy.id] },
    ]);
  },
};
