import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { RejectDelayReportModal } from "~/features/delay/components/RejectDelayReportModal";
import { DelayReasonCode, DelayReport, DelayReportStatus } from "~/features/delay/model/delay.model";
import type { RejectDelayReportRequest } from "~/features/delay/request";
import { FlightStatus } from "~/features/flight";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { flightFixture, trackedFlight } from "../../fixtures/flights";
import { CAPTAIN } from "../../fixtures/tracking";
import { openedDialog } from "../../support/modal";

type RejectArgs = {
  report: DelayReport;
  rejectDelayReport: (reportId: string, body: RejectDelayReportRequest) => Promise<void>;
  close: () => void;
};

const flight = flightFixture({ route: "nat", status: FlightStatus.TaxiingOut, delayMinutes: 25 });

const report = new DelayReport({
  id: "4c8e2f1a-7b3d-4e59-9a06-2d5f8c1b7e34",
  delayMinutes: 25,
  reasonCode: DelayReasonCode.LatePushbackCrew,
  freeText: "Tug arrived 25 minutes after the pushback request.",
  status: DelayReportStatus.Pending,
  reportedBy: { id: CAPTAIN.id, name: CAPTAIN.name },
  decidedBy: null,
  rejectionReason: null,
  decidedAt: null,
  createdAt: "2026-01-06T09:40:00.000Z",
});

const REASON = "The tug was on stand in time; the pushback was requested late. Use ATC startup delay instead.";

const alreadyAccepted = fn(async () => {
  throw {
    statusCode: 409,
    error: "Conflict",
    message: "This delay allocation report has already been accepted and is frozen.",
  };
});

const meta = {
  title: "Operations/Flight/Reject delay report",
  render: ({ report, rejectDelayReport, close }) => (
    <TrackedFlightContext.Provider value={{ ...trackedFlight(flight), rejectDelayReport }}>
      <RejectDelayReportModal report={report} close={close} />
    </TrackedFlightContext.Provider>
  ),
  args: {
    report,
    rejectDelayReport: fn(async () => {}),
    close: fn(),
  },
  argTypes: {
    report: { control: false },
    rejectDelayReport: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Reject on a pending delay report on a flight's Delays page, for Operations. It names the minutes and the reason the crew allocated, and asks for a reason the crew can act on, at least three characters. Rejecting sends the report back to the crew to amend or remove, and the flight can't be closed until it is replaced. The confirm is red and never takes ⌘↵.",
      },
    },
  },
} satisfies Meta<RejectArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Rejecting: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The captain allocated 25 minutes of LH82's delay to a late pushback crew. Operations send it back with a reason, which goes out trimmed, and the dialog closes.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Reject delay report");
    await expect(dialog.getByText(/back to the crew to amend/)).toHaveTextContent(
      "This sends the 25-minute allocation for Late arrival of pushback crew back to the crew to amend or remove. The flight cannot be closed until the report is replaced.",
    );

    const reason = dialog.getByRole("textbox", { name: /Rejection reason/ });
    await userEvent.type(reason, `  ${REASON}  `);
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.rejectDelayReport).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Reject report" }));

    await waitFor(() => expect(args.close).toHaveBeenCalled());
    await expect(args.rejectDelayReport).toHaveBeenCalledTimes(1);
    await expect(args.rejectDelayReport).toHaveBeenCalledWith(report.id, { rejectionReason: REASON });
  },
};

export const ReasonRequired: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations pressed Reject report with no reason, then typed only two letters. The field says what it needs each time, and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Reject delay report");
    await userEvent.click(dialog.getByRole("button", { name: "Reject report" }));
    await waitFor(() => expect(dialog.getByText("Rejection reason is required")).toBeVisible());

    await userEvent.type(dialog.getByRole("textbox", { name: /Rejection reason/ }), "no");
    await waitFor(() => expect(dialog.getByText("Give the crew a clear reason (at least 3 characters)")).toBeVisible());

    await userEvent.click(dialog.getByRole("button", { name: "Reject report" }));
    await expect(args.rejectDelayReport).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const AlreadyAccepted: Story = {
  args: { rejectDelayReport: alreadyAccepted },
  parameters: {
    docs: {
      description: {
        story:
          "Another Operations user accepted the report a moment earlier, so the API refuses the rejection. The page says why and the dialog stays open with the reason as typed.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Reject delay report");
    const reason = dialog.getByRole("textbox", { name: /Rejection reason/ });
    await userEvent.type(reason, REASON);
    await userEvent.click(dialog.getByRole("button", { name: "Reject report" }));

    await waitFor(() => expect(alreadyAccepted).toHaveBeenCalledWith(report.id, { rejectionReason: REASON }));
    await expect(reason).toHaveValue(REASON);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

const unanswered = fn(() => new Promise<void>(() => {}));

export const WaitingForTheApi: Story = {
  args: { rejectDelayReport: unanswered },
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered the rejection yet. The dialog stays open with the reason as typed and shows no pending state: Reject report and Cancel stay as they were.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Reject delay report");
    const reason = dialog.getByRole("textbox", { name: /Rejection reason/ });
    await userEvent.type(reason, REASON);
    await userEvent.click(dialog.getByRole("button", { name: "Reject report" }));

    await waitFor(() => expect(unanswered).toHaveBeenCalledWith(report.id, { rejectionReason: REASON }));
    await expect(reason).toHaveValue(REASON);
    await expect(dialog.getByRole("button", { name: "Reject report" })).toBeEnabled();
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeEnabled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const KeepingTheReport: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations started a reason, then Cancel and Escape both close it and the report stays pending.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Reject delay report");
    await userEvent.type(dialog.getByRole("textbox", { name: /Rejection reason/ }), "Wrong code");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.rejectDelayReport).not.toHaveBeenCalled();
  },
};
