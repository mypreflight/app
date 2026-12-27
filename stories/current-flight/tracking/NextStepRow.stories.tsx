import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { NextStepRow } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/NextStepRow";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { UserRole } from "~/features/user/model/user.model";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { flightFixture, livePositionEvents, trackedFlight } from "../../fixtures/flights";
import { signedInAs } from "../../support/auth";
import { atWidth } from "../../support/frames";

type RowArgs = {
  status: FlightStatus;
  liveSignal: boolean;
};

const meta = {
  title: "Current flight/Tracking/Next step on a card",
  render: ({ status, liveSignal }) => (
    <TrackedFlightContext.Provider
      value={trackedFlight(flightFixture({ status }), liveSignal ? livePositionEvents() : [], null)}
    >
      <TintedCard title="Taxi in">
        <NextStepRow />
      </TintedCard>
    </TrackedFlightContext.Provider>
  ),
  decorators: [atWidth(368), signedInAs(UserRole.CabinCrew)],
  args: { status: FlightStatus.TaxiingIn, liveSignal: true },
  parameters: {
    docs: {
      description: {
        component:
          "How a view's first card moves the flight on: the same panel as on Preflight while the pilot reports the step, and one quiet line with a cog while the Transponder does.",
      },
    },
  },
} satisfies Meta<RowArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ReportedByThePilot: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Parked on stand?" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Report on-block" })).toBeVisible();
  },
};

export const ReportedAutomatically: Story = {
  args: { status: FlightStatus.TaxiingOut },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Reported automatically once airborne.")).toBeVisible();
    await expect(canvas.getByRole("button", { name: /^Troubleshoot/ })).toBeVisible();
  },
};

/** On Approach the card is as wide as the page, so the button stands beside the question. */
export const Wide: Story = {
  args: { status: FlightStatus.InCruise, liveSignal: false },
  decorators: [atWidth(1100)],
  globals: { viewport: { value: "laptop" } },
};
