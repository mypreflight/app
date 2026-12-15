import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { CancellationBanner } from "~/features/flight/components/Dashboard/History/Header/CancellationBanner";
import { FlightCancellationReason, FlightCanceller } from "~/features/flight/model/cancellation.model";

const meta = {
  title: "History/Flight history/Cancellation banner",
  component: CancellationBanner,
  args: {
    cancellation: {
      reason: FlightCancellationReason.SimulatorCrashed,
      note: "CTD over the Atlantic, two hours in.",
      statusAtCancellation: FlightStatus.InCruise,
      cancelledBy: FlightCanceller.Pilot,
      cancelledAt: new Date("2026-12-08T14:20:00Z"),
      replacementFlightId: null,
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Heads a cancelled flight's history page for its captain and Operations: who cancelled it and when, the reason, where the flight had got to, the note, and a link to the flight put back on the schedule when it is flown again. Other pilots and the public page see only the Cancelled status.",
      },
    },
  },
} satisfies Meta<typeof CancellationBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ByThePilot: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Cancelled by the pilot/)).toBeVisible();
    await expect(canvas.getByText("Simulator crashed or froze")).toBeVisible();
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};

export const FlownAgain: Story = {
  args: {
    cancellation: {
      reason: FlightCancellationReason.AircraftProblem,
      note: null,
      statusAtCancellation: FlightStatus.CheckedIn,
      cancelledBy: FlightCanceller.Operations,
      cancelledAt: new Date("2026-12-08T09:05:00Z"),
      replacementFlightId: "16b1cd61-c989-4262-89a2-23c9da7ba26a",
    },
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("link", { name: "Back on the schedule as a new flight" }),
    ).toHaveAttribute("href", "/track/16b1cd61-c989-4262-89a2-23c9da7ba26a");
  },
};

export const LeftUnattended: Story = {
  args: {
    cancellation: {
      reason: FlightCancellationReason.NotBoardedWithin24Hours,
      note: null,
      statusAtCancellation: FlightStatus.CheckedIn,
      cancelledBy: FlightCanceller.System,
      cancelledAt: new Date("2026-12-07T06:00:00Z"),
      replacementFlightId: null,
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/Cancelled by MyPreflight/)).toBeVisible();
  },
};
