import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { type AuthContextType, UseAuth } from "~/app-state/useAuth";
import { RunwayAssignActions } from "~/features/airport/components/Briefing/RunwayAssignActions";
import { CurrentFlightProvider } from "~/features/flight/hooks/useCurrentFlight";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { type User, UserRole } from "~/features/user/model/user.model";
import { frankfurtLayoutRunways } from "../../fixtures/airportBriefing";
import { flightFixture } from "../../fixtures/flights";
import { withApi } from "../../support/api";

const readyFlight = flightFixture({ status: FlightStatus.Ready });
const taxiingFlight = flightFixture({ status: FlightStatus.TaxiingOut });
const runway = frankfurtLayoutRunways[1];
const assignDeparture = fn(async () => {});
const assignArrival = fn(async () => {});

const meta = {
  title: "Library/Airport briefing/Runway assignment",
  component: RunwayAssignActions,
  decorators: [
    (Story) => (
      <UseAuth.Provider
        value={
          {
            user: { id: "pilot", role: UserRole.CabinCrew, currentFlightId: readyFlight.id, name: "Rick Doe" } as User,
            isLoading: false,
            refreshUser: async () => {},
          } as AuthContextType
        }
      >
        <CurrentFlightProvider>
          <div className="w-64">
            <Story />
          </div>
        </CurrentFlightProvider>
      </UseAuth.Provider>
    ),
    withApi({
      flightService: {
        fetchById: async () => readyFlight,
        assignDepartureRunway: assignDeparture,
        assignArrivalRunway: assignArrival,
      },
    }),
  ],
  args: {
    flight: readyFlight,
    runways: [{ end: "departure", runwayId: null }],
    runway,
  },
  parameters: {
    docs: {
      description: {
        component: `
The actions under a runway's popup on the pilot's departure or arrival airport. Each end the airport serves on the
flight gets its own: a button that sets the runway, the same assignment as on the briefing, with the same locks, or a line saying it is
already the flight's runway there. The departure runway can be changed until off-block and the arrival runway until
landing; after that the popup says so.
`,
      },
    },
  },
  beforeEach: () => {
    assignDeparture.mockClear();
    assignArrival.mockClear();
  },
} satisfies Meta<typeof RunwayAssignActions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SetsTheDepartureRunway: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Set as departure runway" }));
    await waitFor(() => expect(assignDeparture).toHaveBeenCalledWith(readyFlight.id, runway.id));
    await waitFor(() =>
      expect(within(canvasElement).getByRole("button", { name: "Set as departure runway" })).toBeEnabled(),
    );
  },
};

export const AlreadyTheRunway: Story = {
  args: { runways: [{ end: "departure", runwayId: runway.id }] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(`Your departure runway on ${readyFlight.flightNumber}`)).toBeVisible();
    await expect(within(canvasElement).queryByRole("button")).toBeNull();
  },
};

export const AfterOffBlock: Story = {
  args: {
    flight: taxiingFlight,
    runways: [
      { end: "departure", runwayId: null },
      { end: "arrival", runwayId: null },
    ],
  },
  parameters: {
    docs: {
      description: {
        story: "A round trip taxiing out: the departure runway is settled, the arrival runway can still be set.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Departure runway can't be changed after off-block.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Set as arrival runway" }));
    await waitFor(() => expect(assignArrival).toHaveBeenCalledWith(taxiingFlight.id, runway.id));
  },
};

export const WhileDiverting: Story = {
  args: {
    flight: Object.assign(flightFixture({ status: FlightStatus.InCruise }), { isFlightDiverted: true }),
    runways: [{ end: "arrival", runwayId: null }],
  },
  parameters: {
    docs: {
      description: {
        story: "A diverted flight's arrival runway at its planned destination stays as it is, as on the briefing.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Arrival runway can't be changed while diverting.")).toBeVisible();
    await expect(within(canvasElement).queryByRole("button")).toBeNull();
  },
};
