import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { FlightServiceType, GroundHandlingService } from "~/features/flight";
import { GroundHandlingCard } from "~/features/flight/components/Briefing/GroundHandlingCard";
import {
  GROUND_HANDLING_SCENARIOS,
  type GroundHandlingScenario,
  groundHandlingFixture,
} from "../../../fixtures/groundHandling";
import { atWidth } from "../../../support/frames";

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
