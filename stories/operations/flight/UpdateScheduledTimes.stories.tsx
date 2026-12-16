import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { UpdateScheduledTimesheetModal } from "~/features/flight/components/Modal/UpdateScheduledTimesheetModal";
import { plannedFlight } from "../../fixtures/operationsFlight";
import { openedDialog } from "../../support/modal";

const flight = plannedFlight();

const LATER_TAKEOFF = "06-01-2026 09:35";

const rescheduled = {
  offBlockTime: new Date("2026-01-06T09:00:00.000Z"),
  takeoffTime: new Date("2026-01-06T09:35:00.000Z"),
  arrivalTime: new Date("2026-01-06T17:10:00.000Z"),
  onBlockTime: new Date("2026-01-06T17:25:00.000Z"),
};

const meta = {
  title: "Operations/Flight/Update scheduled times",
  component: UpdateScheduledTimesheetModal,
  args: {
    flight,
    update: fn(),
    cancel: fn(),
  },
  argTypes: {
    flight: { control: false },
    update: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Update on the Scheduled timesheet card of a flight's Timesheet page, until the flight is released to the pilot. It holds the four scheduled times in UTC, typed as DD-MM-YYYY HH:mm, with the taxi-out, air, taxi-in and block times between them worked out as they change; a negative one turns red. Each time has to come after the one before it, and all four are saved at once.",
      },
    },
  },
} satisfies Meta<typeof UpdateScheduledTimesheetModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Rescheduling: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "LH82 is scheduled off-block at 09:00 and airborne at 09:20. Operations move the takeoff to 09:35 for a later slot: the taxi out grows to 35 minutes, the air time shrinks to 7 h 35, and the four times are saved.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update scheduled times");
    await expect(dialog.getByRole("textbox", { name: /Off-block time/ })).toHaveValue("06-01-2026 09:00");
    await expect(dialog.getByRole("textbox", { name: /Arrival time/ })).toHaveValue("06-01-2026 17:10");
    await expect(dialog.getByRole("textbox", { name: /On-block time/ })).toHaveValue("06-01-2026 17:25");
    await expect(dialog.getByText("20 minutes")).toBeInTheDocument();
    await expect(dialog.getByText("07:50 hours")).toBeInTheDocument();
    await expect(dialog.getByText("15 minutes")).toBeInTheDocument();
    await expect(dialog.getByText("08:25 hours")).toBeInTheDocument();

    const takeoff = dialog.getByRole("textbox", { name: /Takeoff time/ });
    await expect(takeoff).toHaveValue("06-01-2026 09:20");
    await userEvent.clear(takeoff);
    await userEvent.type(takeoff, LATER_TAKEOFF);
    await userEvent.tab();

    await waitFor(() => expect(dialog.getByText("35 minutes")).toBeInTheDocument());
    await expect(dialog.getByText("07:35 hours")).toBeInTheDocument();
    await expect(dialog.getByText("08:25 hours")).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(args.update).toHaveBeenCalledWith(flight.id, rescheduled));
    await expect(args.cancel).not.toHaveBeenCalled();
  },
};

export const SavingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story: "A routine save also takes ⌘↵ (Ctrl↵ off Apple devices), straight from the time just typed.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update scheduled times");
    const takeoff = dialog.getByRole("textbox", { name: /Takeoff time/ });
    await userEvent.clear(takeoff);
    await userEvent.type(takeoff, LATER_TAKEOFF);
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(args.update).toHaveBeenCalledWith(flight.id, rescheduled));
  },
};

export const TakeoffBeforeOffBlock: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The takeoff was typed as 08:50, ten minutes before off-block. The taxi out turns red and negative, and saving is refused with the reason under the field.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update scheduled times");
    const takeoff = dialog.getByRole("textbox", { name: /Takeoff time/ });
    await userEvent.clear(takeoff);
    await userEvent.type(takeoff, "06-01-2026 08:50");
    await userEvent.tab();

    await waitFor(() => expect(dialog.getByText("-10 minutes")).toHaveClass("text-red-700"));

    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(dialog.getByText("Takeoff must be after off-block")).toBeVisible());
    await expect(takeoff).toHaveAttribute("aria-invalid", "true");
    await expect(args.update).not.toHaveBeenCalled();
  },
};

export const UnreadableTakeoff: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The takeoff was left as a date without a time. The times around it can't be worked out, so they show a dash, the field says how to type it, and saving sends nothing.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update scheduled times");
    const takeoff = dialog.getByRole("textbox", { name: /Takeoff time/ });
    await userEvent.clear(takeoff);
    await userEvent.type(takeoff, "06-01-2026");
    await userEvent.tab();

    await waitFor(() => expect(dialog.getByText("Enter the takeoff date and time as DD-MM-YYYY HH:mm")).toBeVisible());
    await expect(dialog.getByText("Taxi out:").parentElement).toHaveTextContent("Taxi out: —");
    await expect(dialog.getByText("Air time:").parentElement).toHaveTextContent("Air time: —");
    await expect(dialog.getByText("Taxi in:").parentElement).toHaveTextContent("Taxi in: 15 minutes");
    await expect(dialog.getByText("Block time:").parentElement).toHaveTextContent("Block time: 08:25 hours");

    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await expect(takeoff).toHaveAttribute("aria-invalid", "true");
    await expect(args.update).not.toHaveBeenCalled();
  },
};

export const UnreadableTakeoffWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story: "⌘↵ straight from an unreadable takeoff doesn't save either: the field says how to type it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update scheduled times");
    const takeoff = dialog.getByRole("textbox", { name: /Takeoff time/ });
    await userEvent.clear(takeoff);
    await userEvent.type(takeoff, "06-01-2026 9");
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(dialog.getByText("Enter the takeoff date and time as DD-MM-YYYY HH:mm")).toBeVisible());
    await expect(args.update).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: {
      description: { story: "Operations typed a new takeoff, then Cancel and Escape both close it without saving." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update scheduled times");
    const takeoff = dialog.getByRole("textbox", { name: /Takeoff time/ });
    await userEvent.clear(takeoff);
    await userEvent.type(takeoff, LATER_TAKEOFF);
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.update).not.toHaveBeenCalled();
  },
};
