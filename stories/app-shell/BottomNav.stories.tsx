import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, within } from "storybook/test";
import { CurrentFlightProvider } from "~/features/flight/hooks/useCurrentFlight";
import { NextFlightProvider } from "~/features/flight/hooks/useNextFlight";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import { RotationStatus } from "~/features/rotation/model/rotation.model";
import type { RotationLegResponse } from "~/features/rotation/request";
import { UserRole } from "~/features/user/model/user.model";
import { BottomNav } from "~/shared/ui/BottomNav/BottomNav";
import { rotationFixture, shuttleLegs } from "../fixtures/fleet";
import { flightFixture } from "../fixtures/flights";
import { withApi } from "../support/api";
import { signedInAs } from "../support/auth";
import { onPage } from "../support/navigation";

const PILOT_ID = "e0370973-b095-4180-8bf0-ab96e224bcd2";

const currentFlight = flightFixture({ status: FlightStatus.CheckedIn });
const nextFlight = flightFixture({ route: "longHaul", status: FlightStatus.Ready });

const legsWithNextFlight: RotationLegResponse[] = shuttleLegs.map((leg, index) =>
  index === 0 ? { ...leg, flight: { id: nextFlight.id, flightNumber: nextFlight.flightNumber, status: "ready" } } : leg,
);

const releasedToThePilot = fn(async () => ({ flights: [nextFlight], totalCount: 1 }));
const nothingReleased = fn(async () => ({ flights: [], totalCount: 0 }));

function flightById(id: string): Promise<Flight> {
  if (id === currentFlight.id) return Promise.resolve(currentFlight);
  if (id === nextFlight.id) return Promise.resolve(nextFlight);

  return Promise.reject(new Error(`No flight ${id} in this story.`));
}

function navigation(canvasElement: HTMLElement) {
  return within(within(canvasElement).getByRole("navigation", { name: "Primary" }));
}

const fetchMine = fn(async () => [rotationFixture({ status: RotationStatus.Ready, legs: legsWithNextFlight })]);

const meta = {
  title: "App shell/Bottom navigation",
  component: BottomNav,
  render: () => (
    <CurrentFlightProvider>
      <NextFlightProvider>
        <BottomNav />
      </NextFlightProvider>
    </CurrentFlightProvider>
  ),
  decorators: [
    (Story) => (
      <div className="w-[393px] max-w-full pt-10 [&>nav]:!static [&>nav]:!block">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: `
The tab bar a phone shows at the bottom of every page, below 768px. A pilot's middle tab is about flying: the
raised, filled Tracking opens the flight they are checked in for; between flights, an outlined Next flight opens
the earliest ready flight Operations released to them; with neither it lies flat as No flight and leads nowhere.
Operations and Admin have tabs of their own and never ask for a next flight. Tracking shows as soon as the signed-in
pilot names a current flight, and while the next flight loads the tab lies flat as Next flight. The current tab sits on a light pill,
and the bar fades into the page above it. The tabs lead to the same places as the side menu's rail from \`md\` up,
and the Profile tab to the same pages as its panels. The frame here shows it in place of the fixed bar.
`,
      },
    },
  },
} satisfies Meta<typeof BottomNav>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Tracking: Story = {
  decorators: [
    signedInAs(UserRole.CabinCrew, PILOT_ID, currentFlight.id),
    withApi({
      flightService: { fetchById: flightById, fetchAllFlights: releasedToThePilot },
      rotationService: { fetchMine },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The pilot is checked in for a flight, with a ready flight after it: the raised tab opens the flight they are on, not the next one.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const nav = navigation(canvasElement);

    await expect(await nav.findByRole("link", { name: "Tracking" })).toHaveAttribute(
      "href",
      `/track/${currentFlight.id}`,
    );
    await expect(nav.queryByText("Next flight")).toBeNull();
    await expect(nav.queryByText("No flight")).toBeNull();
  },
};

export const TrackingBeforeTheFlightLoads: Story = {
  decorators: [
    signedInAs(UserRole.CabinCrew, PILOT_ID, currentFlight.id),
    withApi({
      flightService: {
        fetchById: () => new Promise<Flight>(() => undefined),
        fetchAllFlights: () => new Promise(() => undefined),
      },
      rotationService: { fetchMine: () => new Promise(() => undefined) },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "The signed-in pilot already names their flight, so Tracking is there before the flight itself loads.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(navigation(canvasElement).getByRole("link", { name: "Tracking" })).toHaveAttribute(
      "href",
      `/track/${currentFlight.id}`,
    );
  },
};

export const LoadingTheNextFlight: Story = {
  decorators: [
    signedInAs(UserRole.CabinCrew, PILOT_ID, null),
    withApi({
      flightService: { fetchAllFlights: () => new Promise(() => undefined) },
      rotationService: { fetchMine: async () => [] },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Between flights, while the next flight loads, the tab lies flat as Next flight rather than claiming there is none.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const nav = navigation(canvasElement);

    await expect(nav.getByText("Next flight").closest("[aria-disabled]")).not.toBeNull();
    await expect(nav.queryByText("No flight")).toBeNull();
    await expect(nav.queryByRole("link", { name: "Next flight" })).toBeNull();
  },
};

export const NextFlight: Story = {
  decorators: [
    signedInAs(UserRole.CabinCrew, PILOT_ID, null),
    withApi({
      flightService: { fetchById: flightById, fetchAllFlights: releasedToThePilot },
      rotationService: { fetchMine },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Between flights, with a ready flight Operations released to the pilot ahead: the outlined tab opens that flight's page.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const nav = navigation(canvasElement);
    const tab = await nav.findByRole("link", { name: "Next flight" });

    await expect(tab).toHaveAttribute("href", `/track/${nextFlight.id}`);
    await expect(tab).not.toHaveAttribute("aria-current");
    await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  },
};

export const OnTheNextFlight: Story = {
  decorators: [
    onPage(`/track/${nextFlight.id}`),
    signedInAs(UserRole.CabinCrew, PILOT_ID, null),
    withApi({
      flightService: { fetchById: flightById, fetchAllFlights: releasedToThePilot },
      rotationService: { fetchMine },
    }),
  ],
  parameters: {
    docs: {
      description: { story: "On the next flight's page the outlined tab is the current one and fills lightly." },
    },
  },
  play: async ({ canvasElement }) => {
    const nav = navigation(canvasElement);

    await expect(await nav.findByRole("link", { name: "Next flight" })).toHaveAttribute("aria-current", "page");
  },
};

export const NoFlight: Story = {
  decorators: [
    signedInAs(UserRole.CabinCrew, PILOT_ID, null),
    withApi({
      flightService: { fetchById: flightById, fetchAllFlights: nothingReleased },
      rotationService: { fetchMine: async () => [] },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "Between flights with nothing ready ahead: the middle tab lies flat, dimmed, and leads nowhere.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const nav = navigation(canvasElement);
    const tab = await nav.findByText("No flight");

    await expect(tab.closest("[aria-disabled]")).not.toBeNull();
    await expect(nav.queryByRole("link", { name: /flight|Tracking/ })).toBeNull();
  },
};

const operationsFetchMine = fn(async () => []);

export const Operations: Story = {
  decorators: [
    signedInAs(UserRole.Operations, PILOT_ID, null),
    withApi({ rotationService: { fetchMine: operationsFetchMine } }),
  ],
  parameters: {
    docs: { description: { story: "Operations get their own tabs, and their bar never looks for a next flight." } },
  },
  play: async ({ canvasElement }) => {
    const nav = navigation(canvasElement);

    await expect(await nav.findByRole("link", { name: "Flight plans" })).toBeVisible();
    await expect(nav.queryByText("No flight")).toBeNull();
    await expect(operationsFetchMine).not.toHaveBeenCalled();
  },
};
