import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { RemoveDelayReportConfirmModal } from "~/features/delay/components/RemoveDelayReportConfirmModal";
import { DelayReasonCode, DelayReport } from "~/features/delay/model/delay.model";
import { type Flight, FlightStatus } from "~/features/flight";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { pendingStartupDelay } from "../../../fixtures/abnormal";
import { flightFixture, trackedFlight } from "../../../fixtures/flights";
import { openedDialog } from "../../../support/modal";

type RemoveArgs = {
  flight: Flight;
  report: DelayReport;
  removeDelayReport: (reportId: string) => Promise<void>;
  close: () => void;
};

const pendingTugDelay = new DelayReport({
  id: "0d5b8f3a-6e2c-4a91-b7f4-3c9e1a6d2b58",
  delayMinutes: 1,
  reasonCode: DelayReasonCode.TugBroken,
  freeText: null,
  status: pendingStartupDelay.status,
  reportedBy: pendingStartupDelay.reportedBy,
  decidedBy: null,
  rejectionReason: null,
  decidedAt: null,
  createdAt: pendingStartupDelay.createdAt.toISOString(),
});

const alreadyAccepted = {
  statusCode: 409,
  message: "This delay allocation report has already been accepted and is frozen.",
};

const meta = {
  title: "Current flight/Documents/Delay report/Remove delay report",
  render: ({ flight, report, removeDelayReport, close }) => (
    <TrackedFlightContext.Provider value={{ ...trackedFlight(flight), removeDelayReport }}>
      <RemoveDelayReportConfirmModal report={report} close={close} />
    </TrackedFlightContext.Provider>
  ),
  args: {
    flight: flightFixture({ status: FlightStatus.InCruise, delayMinutes: 25 }),
    report: pendingStartupDelay,
    removeDelayReport: fn(async () => {}),
    close: fn(),
  },
  argTypes: {
    flight: { control: false },
    report: { control: false },
    removeDelayReport: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from the bin on a delay report in the flight's Delay report document, for the pilot. Only a report Operations
haven't decided yet has the bin.

Removing a report gives its minutes back to the unallocated total, so the pilot can file them under another reason. The
confirm is red, so it never takes ⌘↵.
`,
      },
    },
  },
} satisfies Meta<RemoveArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirming: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot filed 12 minutes as an ATC startup delay and now removes the report before Operations decide.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove delay report");
    await expect(dialog.getByText(/This removes the 12-minute allocation for/)).toBeInTheDocument();
    await expect(dialog.getByText("ATC startup delay")).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.removeDelayReport).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Remove report" }));

    await waitFor(() => expect(args.removeDelayReport).toHaveBeenCalledWith(pendingStartupDelay.id));
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const OneMinute: Story = {
  args: { report: pendingTugDelay },
  parameters: {
    docs: {
      description: { story: "A one-minute report for a broken tug, removed the same way." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove delay report");
    await expect(dialog.getByText(/This removes the 1-minute allocation for/)).toBeInTheDocument();
    await expect(dialog.getByText("Tug broken")).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: "Remove report" }));

    await waitFor(() => expect(args.removeDelayReport).toHaveBeenCalledWith(pendingTugDelay.id));
  },
};

export const KeepingTheReport: Story = {
  parameters: {
    docs: {
      description: { story: "The pilot changed their mind: Cancel and Escape both close it and the report stays." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove delay report");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.removeDelayReport).not.toHaveBeenCalled();
  },
};

export const Removing: Story = {
  args: { removeDelayReport: fn(() => new Promise<void>(() => {})) },
  parameters: {
    docs: {
      description: { story: "The API hasn't answered the removal yet, so neither button can be pressed again." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove delay report");
    await userEvent.click(dialog.getByRole("button", { name: "Remove report" }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Remove report/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(args.removeDelayReport).toHaveBeenCalledTimes(1);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const AcceptedMeanwhile: Story = {
  args: {
    removeDelayReport: fn(async () => {
      throw alreadyAccepted;
    }),
  },
  parameters: {
    docs: {
      description: {
        story:
          "Operations accepted the report a moment earlier, which freezes it, so the API refuses. The dialog stays open with its buttons back, and the message goes to a toast.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove delay report");
    await userEvent.click(dialog.getByRole("button", { name: "Remove report" }));

    await waitFor(() => expect(args.removeDelayReport).toHaveBeenCalledWith(pendingStartupDelay.id));
    await waitFor(() => expect(dialog.getByRole("button", { name: "Remove report" })).toBeEnabled());
    await expect(args.close).not.toHaveBeenCalled();
  },
};
