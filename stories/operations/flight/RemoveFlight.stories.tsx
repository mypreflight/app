import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { RemoveFlightModal } from "~/features/flight/components/Modal/RemoveFlightModal";
import { formatDate } from "~/shared/lib/time";
import { plannedFlight } from "../../fixtures/operationsFlight";
import { openedDialog } from "../../support/modal";

const flight = plannedFlight();

const meta = {
  title: "Operations/Flight/Remove flight",
  component: RemoveFlightModal,
  args: {
    flight,
    remove: fn(),
    cancel: fn(),
  },
  argTypes: {
    flight: { control: false },
    remove: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from the bin button in the header of a flight's Operations pages, until the flight is released to the pilot. It names the flight, its route and its scheduled takeoff. Removing a flight can't be undone, so the confirm is red, names the flight and never takes ⌘↵; once the flight is gone the page returns to the flights list.",
      },
    },
  },
} satisfies Meta<typeof RemoveFlightModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirming: Story = {
  parameters: {
    docs: { description: { story: "Operations chose to remove LH82 and the dialog asks them to confirm." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove flight");
    await expect(dialog.getByText(/departing at/)).toHaveTextContent(
      `Remove flight LH82 from Frankfurt (FRA) to New York (JFK), departing at ${formatDate(flight.timesheet.scheduled.takeoffTime)}?`,
    );
    await expect(dialog.getByText("This cannot be undone.")).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.remove).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Remove flight LH82" }));
    await expect(args.remove).toHaveBeenCalledWith(flight.id);
  },
};

export const KeepingTheFlight: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without removing." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove flight");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.remove).not.toHaveBeenCalled();
  },
};
