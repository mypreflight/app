import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { type AuthContextType, UseAuth } from "~/app-state/useAuth";
import { StandAssignActions } from "~/features/airport/components/Briefing/StandAssignActions";
import { CurrentFlightProvider } from "~/features/flight/hooks/useCurrentFlight";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { type User, UserRole } from "~/features/user/model/user.model";
import { frankfurtLayoutStands } from "../../fixtures/airportBriefing";
import { flightFixture } from "../../fixtures/flights";
import { withApi } from "../../support/api";

const readyFlight = flightFixture({ status: FlightStatus.Ready });
const cruisingFlight = flightFixture({ status: FlightStatus.InCruise });
const stand = frankfurtLayoutStands[1];
const assignDeparture = fn(async () => {});
const assignArrival = fn(async () => {});

const meta = {
  title: "Library/Airport briefing/Stand assignment",
  component: StandAssignActions,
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
        assignDepartureParkingPosition: assignDeparture,
        assignArrivalParkingPosition: assignArrival,
      },
    }),
  ],
  args: {
    flight: readyFlight,
    stands: [{ end: "departure", parkingPositionId: null }],
    parkingPosition: stand,
  },
  parameters: {
    docs: {
      description: {
        component: `
The actions under a stand's popup on the pilot's departure or arrival airport. Each end the airport serves on the
flight gets its own: a button that sets the stand, the same assignment as on the briefing, with the same locks, or a line saying it is
already the flight's stand there. The departure stand can be changed until boarding starts and the arrival stand
until on-block; after that the popup says so.
`,
      },
    },
  },
  beforeEach: () => {
    assignDeparture.mockClear();
    assignArrival.mockClear();
  },
} satisfies Meta<typeof StandAssignActions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SetsTheDepartureStand: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Set as departure stand" }));
    await waitFor(() => expect(assignDeparture).toHaveBeenCalledWith(readyFlight.id, stand.id));
    await waitFor(() =>
      expect(within(canvasElement).getByRole("button", { name: "Set as departure stand" })).toBeEnabled(),
    );
  },
};

export const AlreadyTheStand: Story = {
  args: { stands: [{ end: "departure", parkingPositionId: stand.id }] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(`Your departure stand on ${readyFlight.flightNumber}`)).toBeVisible();
    await expect(within(canvasElement).queryByRole("button")).toBeNull();
  },
};

export const AfterBoardingStarted: Story = {
  args: {
    flight: cruisingFlight,
    stands: [
      { end: "departure", parkingPositionId: null },
      { end: "arrival", parkingPositionId: null },
    ],
  },
  parameters: {
    docs: {
      description: {
        story: "A round trip in cruise: the departure stand is settled, the arrival stand can still be set.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Departure stand can't be changed after boarding starts.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Set as arrival stand" }));
    await waitFor(() => expect(assignArrival).toHaveBeenCalledWith(cruisingFlight.id, stand.id));
  },
};

export const WhileDiverting: Story = {
  args: {
    flight: Object.assign(flightFixture({ status: FlightStatus.InCruise }), { isFlightDiverted: true }),
    stands: [{ end: "arrival", parkingPositionId: null }],
  },
  parameters: {
    docs: {
      description: {
        story: "A diverted flight's arrival stand at its planned destination stays as it is, as on the briefing.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Arrival stand can't be changed while diverting.")).toBeVisible();
    await expect(within(canvasElement).queryByRole("button")).toBeNull();
  },
};
