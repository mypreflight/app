import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { type Flight, FlightStatus } from "~/features/flight";
import { ConfirmFlightProgressModal } from "~/features/flight/components/Modal/ConfirmFlightProgressModal";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { flightFixture, trackedFlight } from "../../fixtures/flights";
import { openedDialog } from "../../support/modal";

type ConfirmArgs = {
  flight: Flight;
  action: string;
  note?: string;
  report: () => Promise<void>;
  failureMessage: string;
  close: () => void;
};

const meta = {
  title: "Current flight/Tracking/Confirm progress",
  render: ({ flight, action, note, report, failureMessage, close }) => (
    <TrackedFlightContext.Provider value={trackedFlight(flight)}>
      <ConfirmFlightProgressModal
        action={action}
        note={note}
        report={report}
        failureMessage={failureMessage}
        close={close}
      />
    </TrackedFlightContext.Provider>
  ),
  args: {
    flight: flightFixture({ status: FlightStatus.TaxiingOut }),
    action: "Report takeoff",
    report: fn(async () => {}),
    failureMessage: "Could not report takeoff. Try again.",
    close: fn(),
  },
  argTypes: {
    flight: { control: false },
    report: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from the next step's button on the Tracking page, for the captain, at every step reported with one press: start
boarding, off-block, takeoff, arrival, on-block, and start and finish offboarding. Check-in, finish boarding and closing
the flight have their own dialogs.

The dialog names the status the flight moves to and records the time when the pilot confirms, so a press by mistake
costs nothing. Where automatic detection watches the step, the button reads "Manually report…" and the dialog warns
that the report is only for a step the detection missed. A report the API refuses keeps the dialog open and says it
failed, so the pilot can send it again.
`,
      },
    },
  },
} satisfies Meta<ConfirmArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ReportingTakeoff: Story = {
  parameters: {
    docs: {
      description: {
        story: "AA4912 is taxiing out and the pilot reports takeoff: the flight moves to In cruise.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Report takeoff");
    await expect(dialog.getByText(/moves to/)).toHaveTextContent(
      "AA4912 moves to In cruise. The time is recorded when you confirm.",
    );

    await userEvent.click(dialog.getByRole("button", { name: "Report takeoff" }));

    await waitFor(() => expect(args.close).toHaveBeenCalled());
    await expect(args.report).toHaveBeenCalledTimes(1);
  },
};

export const StartingBoardingWithTheKeyboard: Story = {
  args: {
    flight: flightFixture({ status: FlightStatus.CheckedIn }),
    action: "Start boarding",
    failureMessage: "Could not start boarding. Try again.",
  },
  parameters: {
    docs: {
      description: {
        story: "The crew checked in and the pilot starts boarding with ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Start boarding");
    await expect(dialog.getByText("Boarding in progress")).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(args.report).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const StartingLoadingCargo: Story = {
  args: {
    flight: flightFixture({ route: "longHaul", status: FlightStatus.CheckedIn }),
    action: "Start loading",
    failureMessage: "Could not start loading. Try again.",
  },
  parameters: {
    docs: {
      description: {
        story:
          "On AA2021, a freighter, the same step starts loading cargo, so the flight moves to Loading in progress.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Start loading");
    await expect(dialog.getByText(/moves to/)).toHaveTextContent(
      "AA2021 moves to Loading in progress. The time is recorded when you confirm.",
    );

    await userEvent.click(dialog.getByRole("button", { name: "Start loading" }));
    await waitFor(() => expect(args.report).toHaveBeenCalledTimes(1));
  },
};

export const ManualOverride: Story = {
  args: {
    action: "Manually report takeoff",
    note: "Automatic takeoff detection is active. Report manually only if it missed the takeoff.",
  },
  parameters: {
    docs: {
      description: {
        story:
          "Live position data watches for the takeoff, so the button offers a manual report and the dialog warns in amber that it is only for a takeoff the detection missed.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Manually report takeoff");
    await expect(
      dialog.getByText("Automatic takeoff detection is active. Report manually only if it missed the takeoff."),
    ).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: "Manually report takeoff" }));
    await waitFor(() => expect(args.report).toHaveBeenCalledTimes(1));
  },
};

export const Sending: Story = {
  args: { report: fn(() => new Promise<void>(() => {})) },
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered the report yet. Neither button can be pressed again and Escape doesn't close the dialog, so the report can't be sent twice or lost.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Report takeoff");
    await userEvent.click(dialog.getByRole("button", { name: "Report takeoff" }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Sending…/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();

    await userEvent.keyboard("{Escape}");
    await expect(args.close).not.toHaveBeenCalled();
    await expect(args.report).toHaveBeenCalledTimes(1);
  },
};

export const Refused: Story = {
  args: { report: fn(async () => Promise.reject({ statusCode: 409 })) },
  parameters: {
    docs: {
      description: {
        story:
          "The API refused the report, for example because the ADS-B detector reported takeoff a moment earlier. The dialog stays open, says the report failed, and can send it again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Report takeoff");
    await userEvent.click(dialog.getByRole("button", { name: "Report takeoff" }));

    await expect(await dialog.findByRole("alert")).toHaveTextContent("Could not report takeoff. Try again.");
    await expect(dialog.getByRole("button", { name: "Report takeoff" })).toBeEnabled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const NotYet: Story = {
  parameters: {
    docs: {
      description: { story: "The pilot pressed the button too early: Cancel and Escape both close without reporting." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Report takeoff");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.report).not.toHaveBeenCalled();
  },
};
