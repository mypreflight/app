import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { ArrivalStandCard } from "~/features/flight/components/Dashboard/Tracking/Card/ArrivalStandCard";
import { DepartureRunwayCard } from "~/features/flight/components/Dashboard/Tracking/Card/DepartureRunwayCard";
import { UserRole } from "~/features/user/model/user.model";
import { natApi, natFlight } from "../../fixtures/briefing";
import assignments from "../../fixtures/frankfurt-departure-assignments.json";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { onNatFlight } from "../../support/briefing";
import { atWidth } from "../../support/frames";
import { openedDialog } from "../../support/modal";

const taxiingIn = natFlight(FlightStatus.TaxiingIn);

const meta = {
  title: "Current flight/Tracking/Runway and stand cards",
  component: DepartureRunwayCard,
  decorators: [onNatFlight, withApi(natApi), signedInAs(UserRole.CabinCrew), atWidth(368)],
  args: { flight: natFlight(FlightStatus.TaxiingOut) },
  parameters: {
    docs: {
      description: {
        component:
          "On Taxi out the departure runway, which can be switched until takeoff, with whether the ATIS puts it in use and the wind along it. On Taxi in the arrival stand, which can be changed until on-block, here or from the map's search.",
      },
    },
  },
} satisfies Meta<typeof DepartureRunwayCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DepartureRunway: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(assignments.runway.designator)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Switch the departure runway" }));
    await expect(await openedDialog(canvasElement)).toBeTruthy();
  },
};

export const DepartureRunwayAfterTakeoff: Story = {
  args: { flight: natFlight(FlightStatus.InCruise) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(assignments.runway.designator)).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

export const ArrivalStand: Story = {
  render: () => (
    <ArrivalStandCard
      flight={taxiingIn}
      assignments={{ status: "ready", ...assignments, terminal: null } as never}
      canChange={true}
      onAssign={fn(async () => {})}
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(assignments.parkingPosition.name)).toBeVisible();
    await expect(within(canvasElement).getByRole("button", { name: /the arrival stand$/ })).toBeEnabled();
  },
};

export const NoArrivalStandYet: Story = {
  render: () => (
    <ArrivalStandCard
      flight={{ ...taxiingIn, arrivalParkingPositionId: null } as never}
      assignments={{ status: "ready", runway: null, parkingPosition: null, terminal: null }}
      canChange={true}
      onAssign={fn(async () => {})}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("No stand assigned yet.")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Assign the arrival stand" })).toBeEnabled();
  },
};
