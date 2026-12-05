import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { FlightServiceType, FlightStatus, GroundHandlingService } from "~/features/flight";
import { FlightPhaseCard } from "~/features/flight/components/Dashboard/Tracking/Progress/FlightPhaseCard";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { serviceDuring } from "~/features/flight/model/calculation/groundHandling.calculation";
import { flightFixture, trackedFlight } from "../../fixtures/flights";
import {
  GROUND_HANDLING_SCENARIOS,
  type GroundHandlingScenario,
  groundHandlingsFixture,
} from "../../fixtures/groundHandling";
import { atWidth } from "../../support/frames";

type PhaseCardArgs = {
  status: FlightStatus;
  serviceType: FlightServiceType;
  groundHandling: GroundHandlingScenario | null;
};

function PhaseCard({ status, serviceType, groundHandling }: PhaseCardArgs) {
  const flight = flightFixture({ status, serviceType });
  const service = serviceDuring(status) ?? GroundHandlingService.Boarding;

  return (
    <TrackedFlightContext.Provider
      value={{ ...trackedFlight(flight), groundHandling: groundHandlingsFixture(groundHandling, service, flight.id) }}
    >
      <FlightPhaseCard />
    </TrackedFlightContext.Provider>
  );
}

const meta = {
  title: "Current flight/Tracking/Flight phase card",
  component: PhaseCard,
  decorators: [atWidth(1100)],
  args: {
    status: FlightStatus.BoardingStarted,
    serviceType: FlightServiceType.Passenger,
    groundHandling: "estimate",
  },
  argTypes: {
    status: { control: "select", options: Object.values(FlightStatus) },
    serviceType: { control: "inline-radio", options: Object.values(FlightServiceType) },
    groundHandling: {
      control: "select",
      options: [null, ...GROUND_HANDLING_SCENARIOS],
      description:
        "What GSX last reported for boarding (before off-block) or deboarding (from on-block), or null when it reported nothing.",
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The Tracking view's phase card. While GSX is boarding or deboarding and its last report is under a minute old, a line under the phase figure gives GSX's estimated finish. Without a fresh report the line is left out.",
      },
    },
  },
} satisfies Meta<typeof PhaseCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BoardingWithEstimate: Story = {
  parameters: {
    docs: { description: { story: "Boarding under way, with an estimated finish beside the off-block countdown." } },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/ends about/)).toBeInTheDocument();
  },
};

export const BoardingEstimating: Story = {
  args: { groundHandling: "estimating" },
  parameters: {
    docs: { description: { story: "Boarding has just started, so there's no estimate yet." } },
  },
};

export const BoardingFinishingUp: Story = {
  args: { groundHandling: "finishingUp" },
  parameters: {
    docs: { description: { story: "Every count is full and GSX hasn't completed boarding yet." } },
  },
};

export const BoardingStale: Story = {
  args: { groundHandling: "stale" },
  parameters: {
    docs: { description: { story: "GSX's last report is over a minute old, so the line is left out." } },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByText(/per GSX|in GSX/)).not.toBeInTheDocument();
  },
};

export const DeboardingWithEstimate: Story = {
  args: { status: FlightStatus.OffboardingStarted },
  parameters: {
    docs: { description: { story: "Deboarding under way, with its estimated finish under the block time." } },
  },
};

export const LoadingCargo: Story = {
  args: { serviceType: FlightServiceType.Cargo, groundHandling: "freighter" },
  parameters: {
    docs: { description: { story: "A cargo flight reads as loading cargo." } },
  },
};
