import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { FlightStateCell } from "~/features/flight/components/Table/Cell/FlightStateCell";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import { flightFixture } from "../../../fixtures/flights";
import { atWidth, onCard } from "../../../support/frames";

type Changes = Partial<Pick<Flight, "pilot" | "hasActiveEmergency" | "isOffBlockDelayed">>;

function flight(status: FlightStatus, changes: Changes): Flight {
  return Object.assign(flightFixture({ status }), changes);
}

const meta = {
  title: "Operations/Flight/Flight table/Status",
  component: FlightStateCell,
  decorators: [atWidth(200), onCard],
  args: { flight: flightFixture() },
  argTypes: { flight: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The status, and under it the one thing Operations should know: an emergency before a diversion before a delay, or what a flight that hasn't started waits for.",
      },
    },
  },
} satisfies Meta<typeof FlightStateCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Emergency: Story = {
  args: { flight: flight(FlightStatus.InCruise, { hasActiveEmergency: true, isOffBlockDelayed: true }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("In cruise")).toBeVisible();
    await expect(canvas.getByText("Emergency")).toBeVisible();
    await expect(canvas.queryByText("Delayed")).toBeNull();
  },
};

export const NeedsACaptain: Story = {
  args: { flight: flight(FlightStatus.Ready, { pilot: null }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Needs a captain")).toBeVisible();
  },
};

export const NotReleased: Story = {
  args: { flight: flight(FlightStatus.Created, { pilot: null }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Not released yet")).toBeVisible();
    await expect(canvas.queryByText("Needs a captain")).toBeNull();
  },
};
