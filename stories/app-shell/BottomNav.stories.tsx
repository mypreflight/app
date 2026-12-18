import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React, { type ReactNode, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { expect, fn, within } from "storybook/test";
import { type AuthContextType, UseAuth } from "~/app-state/useAuth";
import { CurrentFlightProvider } from "~/features/flight/hooks/useCurrentFlight";
import { NextFlightProvider } from "~/features/flight/hooks/useNextFlight";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import { RotationStatus } from "~/features/rotation/model/rotation.model";
import type { RotationLegResponse } from "~/features/rotation/request";
import { type User, UserRole } from "~/features/user/model/user.model";
import { BottomNav } from "~/shared/ui/BottomNav/BottomNav";
import { rotationFixture, shuttleLegs } from "../fixtures/fleet";
import { flightFixture } from "../fixtures/flights";
import { withApi } from "../support/api";

const PILOT_ID = "e0370973-b095-4180-8bf0-ab96e224bcd2";

const currentFlight = flightFixture({ status: FlightStatus.CheckedIn });
const nextFlight = flightFixture({ route: "longHaul", status: FlightStatus.Ready });

const legsWithNextFlight: RotationLegResponse[] = shuttleLegs.map((leg, index) =>
  index === 0 ? { ...leg, flight: { id: nextFlight.id, flightNumber: nextFlight.flightNumber, status: "ready" } } : leg,
);

function signedIn(role: UserRole, currentFlightId: string | null): Decorator {
  const value = {
    user: { id: PILOT_ID, role, name: "Rick Doe", email: "cabin-crew@example.com", currentFlightId } as User,
    isLoading: false,
  } as AuthContextType;

  return (Story) => (
    <UseAuth.Provider value={value}>
      <Story />
    </UseAuth.Provider>
  );
}

function flightById(id: string): Promise<Flight> {
  if (id === currentFlight.id) return Promise.resolve(currentFlight);
  if (id === nextFlight.id) return Promise.resolve(nextFlight);

  return Promise.reject(new Error(`No flight ${id} in this story.`));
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
the next ready leg of their rotations; with neither it lies flat as No flight and leads nowhere. Operations and
Admin have tabs of their own and never ask for rotations. Tracking shows as soon as the signed-in pilot names a
current flight, and while the rotations load the tab lies flat as Next flight. The frame here shows it in place of the fixed bar.
`,
      },
    },
  },
} satisfies Meta<typeof BottomNav>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Tracking: Story = {
  decorators: [
    signedIn(UserRole.CabinCrew, currentFlight.id),
    withApi({ flightService: { fetchById: flightById }, rotationService: { fetchMine } }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The pilot is checked in for a flight, with a ready leg after it: the raised tab opens the flight they are on, not the next one.",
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
    signedIn(UserRole.CabinCrew, currentFlight.id),
    withApi({
      flightService: { fetchById: () => new Promise<Flight>(() => undefined) },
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
    signedIn(UserRole.CabinCrew, null),
    withApi({ rotationService: { fetchMine: () => new Promise(() => undefined) } }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Between flights, while the rotations load, the tab lies flat as Next flight rather than claiming there is none.",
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
    signedIn(UserRole.CabinCrew, null),
    withApi({ flightService: { fetchById: flightById }, rotationService: { fetchMine } }),
  ],
  parameters: {
    docs: {
      description: {
        story: "Between flights, with a ready leg ahead in a rotation: the outlined tab opens that flight's page.",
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
    signedIn(UserRole.CabinCrew, null),
    withApi({ flightService: { fetchById: flightById }, rotationService: { fetchMine } }),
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
    signedIn(UserRole.CabinCrew, null),
    withApi({ flightService: { fetchById: flightById }, rotationService: { fetchMine: async () => [] } }),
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
  decorators: [signedIn(UserRole.Operations, null), withApi({ rotationService: { fetchMine: operationsFetchMine } })],
  parameters: {
    docs: { description: { story: "Operations get their own tabs, and their bar never looks for rotations." } },
  },
  play: async ({ canvasElement }) => {
    const nav = navigation(canvasElement);

    await expect(await nav.findByRole("link", { name: "Flight plans" })).toBeVisible();
    await expect(nav.queryByText("No flight")).toBeNull();
    await expect(operationsFetchMine).not.toHaveBeenCalled();
  },
};
