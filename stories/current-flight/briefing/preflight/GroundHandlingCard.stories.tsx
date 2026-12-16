import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { FlightServiceType, GroundHandlingService, GroundHandlingState } from "~/features/flight";
import { GroundHandlingCard } from "~/features/flight/components/Briefing/GroundHandlingCard";
import { useLocalGroundFeed } from "~/features/flight/hooks/useLocalGroundFeed";
import { withLocalGroundFeed } from "~/features/flight/model/calculation/localGroundFeed.calculation";
import { type LocalGroundFeed, LoopbackPermission } from "~/features/flight/model/localGroundFeed.model";
import {
  GROUND_HANDLING_SCENARIOS,
  type GroundHandlingScenario,
  groundHandlingFixture,
} from "../../../fixtures/groundHandling";
import { atWidth } from "../../../support/frames";
import { type ServedLocalFeed, serveLocalGroundFeed } from "../../../support/localFeed";

type CardArgs = {
  scenario: GroundHandlingScenario;
  service: GroundHandlingService;
  serviceType: FlightServiceType;
};

function ScenarioCard({ scenario, service, serviceType }: CardArgs) {
  return <GroundHandlingCard handling={groundHandlingFixture(scenario, service)} serviceType={serviceType} />;
}

const meta = {
  title: "Current flight/Briefing/Preflight/Ground handling card",
  component: ScenarioCard,
  decorators: [atWidth(380)],
  args: {
    scenario: "estimate",
    service: GroundHandlingService.Boarding,
    serviceType: FlightServiceType.Passenger,
  },
  argTypes: {
    scenario: { control: "select", options: GROUND_HANDLING_SCENARIOS },
    service: { control: "inline-radio", options: Object.values(GroundHandlingService) },
    serviceType: { control: "inline-radio", options: Object.values(FlightServiceType) },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Boarding in the Preflight briefing and deboarding in the Arrival briefing, as GSX counts them, shared by the Transponder while the pilot's GSX integration is on. The counts are GSX's own and can disagree with the manifest and the cargo manifest. The estimate comes from how fast each count has moved so far; the finish is the latest of them. The card appears only once GSX has reported something for the flight.",
      },
    },
  },
} satisfies Meta<typeof ScenarioCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithEstimate: Story = {
  parameters: {
    docs: {
      description: {
        story: "GSX is boarding and every unfinished count has moved, so the finish is estimated.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Estimated finish")).toBeInTheDocument();
    await expect(canvas.getByText("Front hold")).toBeInTheDocument();
    await expect(canvas.getByText(/Trip 3 of 5/)).toBeInTheDocument();
  },
};

export const Estimating: Story = {
  args: { scenario: "estimating" },
  parameters: {
    docs: {
      description: {
        story: "Boarding has just started and a count hasn't moved yet, so there's no rate to estimate from.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Estimating")).toBeInTheDocument();
  },
};

export const FinishingUp: Story = {
  args: { scenario: "finishingUp" },
  parameters: {
    docs: {
      description: { story: "Every count is full, but GSX hasn't said boarding is complete yet." },
    },
  },
};

export const Requested: Story = {
  args: { scenario: "requested" },
  parameters: {
    docs: {
      description: { story: "The pilot requested boarding in GSX and the ground crew hasn't started." },
    },
  },
};

export const Stale: Story = {
  args: { scenario: "stale" },
  parameters: {
    docs: {
      description: {
        story:
          "No report for over a minute, because GSX or the Transponder was closed. The last counts stay, with their time and no estimate.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Last update")).toBeInTheDocument();
    await expect(canvas.queryByText("Estimated finish")).not.toBeInTheDocument();
  },
};

export const Completed: Story = {
  args: { scenario: "completed" },
  parameters: {
    docs: {
      description: { story: "GSX completed boarding. The card keeps the last counts and how long it took." },
    },
  },
};

export const Bypassed: Story = {
  args: { scenario: "bypassed" },
  parameters: {
    docs: {
      description: {
        story: "GSX stopped boarding before it finished, for example when pushback was requested.",
      },
    },
  },
};

export const Deboarding: Story = {
  args: { service: GroundHandlingService.Deboarding },
  parameters: {
    docs: {
      description: { story: "Deboarding in the Arrival briefing, while GSX counts passengers and cargo off." },
    },
  },
};

export const CargoFlight: Story = {
  args: { scenario: "freighter", serviceType: FlightServiceType.Cargo },
  parameters: {
    docs: {
      description: {
        story:
          "A cargo flight reads as loading cargo. GSX boards only the pilots in cargo mode, so the passenger line is left out.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Loading cargo")).toBeInTheDocument();
    await expect(canvas.queryByText("Passengers")).not.toBeInTheDocument();
  },
};

const liveBoarding: LocalGroundFeed = {
  flightId: "flight",
  services: [
    {
      service: GroundHandlingService.Boarding,
      state: GroundHandlingState.Performing,
      passengers: { done: 132, total: 180 },
      bagsPercent: null,
      holds: [{ hold: "front", unit: "ULDs", done: 15, total: 20, trip: 4, trips: 5 }],
    },
  ],
};

type LiveCardProps = {
  flightId: string;
};

function LiveCard({ flightId }: LiveCardProps) {
  const handlings = withLocalGroundFeed(
    { [GroundHandlingService.Boarding]: groundHandlingFixture("estimate") },
    { ...liveBoarding, flightId },
    "flight",
  );
  const boarding = handlings[GroundHandlingService.Boarding];

  return boarding ? <GroundHandlingCard handling={boarding} serviceType={FlightServiceType.Passenger} /> : null;
}

export const LiveOnThisComputer: Story = {
  render: () => <LiveCard flightId="flight" />,
  parameters: {
    docs: {
      description: {
        story:
          "The captain's browser runs on the computer the Transponder runs on, so it reads GSX's counts from the Transponder itself every 2 seconds instead of waiting for the next report to reach MyPreflight. A count GSX doesn't give the Transponder, the bags here, keeps the value MyPreflight has, and the estimate stays MyPreflight's.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("132")).toBeInTheDocument();
    await expect(canvas.getByText("15")).toBeInTheDocument();
    await expect(canvas.getByText(/Trip 4 of 5/)).toBeInTheDocument();
    await expect(canvas.getByText("60")).toBeInTheDocument();
    await expect(canvas.getByText("Estimated finish")).toBeInTheDocument();
  },
};

export const LiveFeedOfAnotherFlight: Story = {
  render: () => <LiveCard flightId="another-flight" />,
  parameters: {
    docs: {
      description: {
        story:
          "The Transponder on this computer is flying another flight, so its counts are left out and the card shows what MyPreflight has.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("87")).toBeInTheDocument();
    await expect(canvas.queryByText("132")).toBeNull();
  },
};

const TRANSPONDER_FEED_PORT = 47744;

function PolledCard() {
  const feed = useLocalGroundFeed(TRANSPONDER_FEED_PORT);
  const boarding = withLocalGroundFeed(
    { [GroundHandlingService.Boarding]: groundHandlingFixture("estimate") },
    feed,
    "flight",
  )[GroundHandlingService.Boarding];

  return boarding ? <GroundHandlingCard handling={boarding} serviceType={FlightServiceType.Passenger} /> : null;
}

let served: ServedLocalFeed | null = null;

function servingTheTransponder(permission: LoopbackPermission) {
  return () => {
    served = serveLocalGroundFeed({ version: 1, gsx: "connected", ...liveBoarding }, permission);
    return served.restore;
  };
}

export const ReadFromTheTransponder: Story = {
  render: () => <PolledCard />,
  beforeEach: servingTheTransponder(LoopbackPermission.Granted),
  parameters: {
    docs: {
      description: {
        story:
          "The same, read the way the flight page reads it: from the Transponder's feed on 127.0.0.1, which the browser lets the page reach once the pilot allows it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText("132")).toBeInTheDocument();
    await expect(served?.requests[0]).toBe("http://127.0.0.1:47744/v1/ground-handling");
  },
};

export const TransponderAccessRefused: Story = {
  render: () => <PolledCard />,
  beforeEach: servingTheTransponder(LoopbackPermission.Denied),
  parameters: {
    docs: {
      description: {
        story:
          "The pilot told the browser not to let MyPreflight reach apps on this computer, so the page never asks the Transponder and shows what MyPreflight has.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("87")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await expect(served?.requests).toHaveLength(0);
    await expect(canvas.queryByText("132")).toBeNull();
  },
};
