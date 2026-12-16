import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { type Flight, FlightStatus } from "~/features/flight";
import { CheckInFlightModal } from "~/features/flight/components/Modal/CheckInFlightModal";
import type { FilledSchedule } from "~/features/flight/model/flight.model";
import { formatDate } from "~/shared/lib/time";
import { flightFixture } from "../../fixtures/flights";
import { openedDialog } from "../../support/modal";

const MINUTE = 60_000;

function toWholeMinute(date: Date): Date {
  return new Date(Math.floor(date.getTime() / MINUTE) * MINUTE);
}

function later(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * MINUTE);
}

function readyFlight(): Flight {
  const flight = flightFixture({ status: FlightStatus.Ready });
  const { offBlockTime, takeoffTime, arrivalTime, onBlockTime } = flight.timesheet.scheduled;

  flight.timesheet = {
    ...flight.timesheet,
    scheduled: {
      offBlockTime: toWholeMinute(offBlockTime),
      takeoffTime: toWholeMinute(takeoffTime),
      arrivalTime: toWholeMinute(arrivalTime),
      onBlockTime: toWholeMinute(onBlockTime),
    },
  };

  return flight;
}

function shifted(schedule: FilledSchedule, minutes: Partial<Record<keyof FilledSchedule, number>>): FilledSchedule {
  return {
    offBlockTime: later(schedule.offBlockTime, minutes.offBlockTime ?? 0),
    takeoffTime: later(schedule.takeoffTime, minutes.takeoffTime ?? 0),
    arrivalTime: later(schedule.arrivalTime, minutes.arrivalTime ?? 0),
    onBlockTime: later(schedule.onBlockTime, minutes.onBlockTime ?? 0),
  };
}

const flight = readyFlight();
const scheduled = flight.timesheet.scheduled;

const OFF_BLOCK = "Estimated off-block (UTC)";
const TAKEOFF = "Estimated takeoff (UTC)";
const ARRIVAL = "Estimated arrival (UTC)";
const ON_BLOCK = "Estimated on-block (UTC)";
const SHIFT = "Move later times with off-block";

const meta = {
  title: "Current flight/Tracking/Check in",
  component: CheckInFlightModal,
  args: {
    flight,
    checkIn: fn(async () => {}),
    close: fn(),
  },
  argTypes: {
    flight: { control: false },
    checkIn: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Check in for flight, the first step on the Tracking page, for the captain while the flight is Ready.

The pilot copies the four estimated block times from the operational flight plan: off-block, takeoff, arrival and
on-block, in UTC as DD-MM-YYYY HH:mm. Each field starts at the scheduled time, which shows beside it, and a badge says
how early or late the estimate runs. Below them the taxi out, air time, taxi in and block time sit beside the scheduled
ones, and read Check times when the times run out of order. While the switch is on, moving off-block moves the three
later times by the same amount, so a late departure needs one edit.
`,
      },
    },
  },
} satisfies Meta<typeof CheckInFlightModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AsScheduled: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The flight plan's estimates match the schedule, so the pilot checks in without changing a field: every time reads On time and AA4912 is checked in with the scheduled times.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Check in");
    await expect(dialog.getByRole("textbox", { name: OFF_BLOCK })).toHaveValue(formatDate(scheduled.offBlockTime));
    await expect(dialog.getByRole("textbox", { name: ON_BLOCK })).toHaveValue(formatDate(scheduled.onBlockTime));
    await expect(dialog.getAllByText("On time")).toHaveLength(4);
    await expect(dialog.getByText("Block time").closest("div")).toHaveTextContent("Block time3h 18mScheduled3h 18m");

    await userEvent.click(dialog.getByRole("button", { name: "Check in AA4912" }));

    await waitFor(() => expect(args.checkIn).toHaveBeenCalledWith(scheduled));
  },
};

export const LateOffBlockMovesLaterTimes: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The flight plan has off-block 10 minutes late. With the switch on, takeoff, arrival and on-block move with it, every time reads 10 min late, and the pilot checks in with ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Check in");
    const offBlock = dialog.getByRole("textbox", { name: OFF_BLOCK });
    await expect(dialog.getByRole("switch", { name: SHIFT })).toBeChecked();

    await userEvent.clear(offBlock);
    await userEvent.type(offBlock, formatDate(later(scheduled.offBlockTime, 10)));
    await userEvent.tab();

    await waitFor(() =>
      expect(dialog.getByRole("textbox", { name: ARRIVAL })).toHaveValue(formatDate(later(scheduled.arrivalTime, 10))),
    );
    await expect(dialog.getByRole("textbox", { name: TAKEOFF })).toHaveValue(
      formatDate(later(scheduled.takeoffTime, 10)),
    );
    await expect(dialog.getAllByText("+10 min late")).toHaveLength(4);

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() =>
      expect(args.checkIn).toHaveBeenCalledWith(
        shifted(scheduled, { offBlockTime: 10, takeoffTime: 10, arrivalTime: 10, onBlockTime: 10 }),
      ),
    );
  },
};

export const OnlyOffBlockMoves: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot turns the switch off and moves off-block 10 minutes later. Only off-block moves, so taxi out shrinks to 5 minutes and the block time to 3h 08m.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Check in");
    const offBlock = dialog.getByRole("textbox", { name: OFF_BLOCK });

    await userEvent.click(dialog.getByRole("switch", { name: SHIFT }));
    await expect(dialog.getByRole("switch", { name: SHIFT })).not.toBeChecked();

    await userEvent.clear(offBlock);
    await userEvent.type(offBlock, formatDate(later(scheduled.offBlockTime, 10)));
    await userEvent.tab();

    await waitFor(() =>
      expect(dialog.getByText("Taxi out").closest("div")).toHaveTextContent("Taxi out5mScheduled15m"),
    );
    await expect(dialog.getByRole("textbox", { name: TAKEOFF })).toHaveValue(formatDate(scheduled.takeoffTime));
    await expect(dialog.getByText("Block time").closest("div")).toHaveTextContent("Block time3h 08mScheduled3h 18m");
    await expect(dialog.getAllByText("+10 min late")).toHaveLength(1);

    await userEvent.click(dialog.getByRole("button", { name: "Check in AA4912" }));

    await waitFor(() => expect(args.checkIn).toHaveBeenCalledWith(shifted(scheduled, { offBlockTime: 10 })));
  },
};

export const TimesOutOfOrder: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "With the switch off, off-block was moved past takeoff and on-block was cleared. Taxi out and block time read Check times, and checking in names both problems under their fields instead of sending anything.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Check in");
    const offBlock = dialog.getByRole("textbox", { name: OFF_BLOCK });

    await userEvent.click(dialog.getByRole("switch", { name: SHIFT }));
    await userEvent.clear(offBlock);
    await userEvent.type(offBlock, formatDate(later(scheduled.takeoffTime, 5)));
    await userEvent.tab();

    await waitFor(() => expect(dialog.getAllByText("Check times")).toHaveLength(2));

    await userEvent.clear(dialog.getByRole("textbox", { name: ON_BLOCK }));
    await userEvent.click(dialog.getByRole("button", { name: "Check in AA4912" }));

    await waitFor(() => expect(dialog.getByText("Takeoff must be after off-block")).toBeVisible());
    await expect(dialog.getByText("Enter the on-block date and time as DD-MM-YYYY HH:mm")).toBeVisible();
    await expect(args.checkIn).not.toHaveBeenCalled();
  },
};

export const CheckingIn: Story = {
  args: { checkIn: fn(() => new Promise<void>(() => {})) },
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered the check-in yet. Neither button can be pressed again and Escape doesn't close the dialog.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Check in");
    await userEvent.click(dialog.getByRole("button", { name: "Check in AA4912" }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Checking in…/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();

    await userEvent.keyboard("{Escape}");
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const NotYet: Story = {
  parameters: {
    docs: {
      description: { story: "The pilot isn't ready to check in: Cancel and Escape both close without checking in." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Check in");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.checkIn).not.toHaveBeenCalled();
  },
};
