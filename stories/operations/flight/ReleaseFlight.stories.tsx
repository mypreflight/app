import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { ReleaseFlightModal } from "~/features/flight/components/Modal/ReleaseFlightModal";
import { formatDate } from "~/shared/lib/time";
import { plannedFlight } from "../../fixtures/operationsFlight";
import { openedDialog } from "../../support/modal";

const flight = plannedFlight();

const meta = {
  title: "Operations/Flight/Release flight",
  component: ReleaseFlightModal,
  args: {
    flight,
    release: fn(),
    cancel: fn(),
  },
  argTypes: {
    flight: { control: false },
    release: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Release for pilot in the header of a flight's Operations pages, while the flight is still being planned and has a preliminary loadsheet. It names the flight, its route and its scheduled takeoff, and says what releasing ends: once the flight is Ready the pilot can start it, and Operations can no longer remove it or change its schedule. When the API refuses the release, such as a loadsheet with more passengers than the cabin seats, the page says why and the dialog stays open.",
      },
    },
  },
} satisfies Meta<typeof ReleaseFlightModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Releasing: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations finished planning LH82 from Frankfurt to New York and release it to the pilot.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Release flight");
    await expect(dialog.getByText(/You are going to release flight/)).toHaveTextContent(
      `You are going to release flight LH82 from Frankfurt (FRA) to New York (JFK), departing at ${formatDate(flight.timesheet.scheduled.takeoffTime)}.`,
    );
    await expect(dialog.getByText(/the pilot will be able to start the flight plan/)).toHaveTextContent(
      "Removing a flight and changing the schedule won’t be available anymore.",
    );

    await userEvent.click(dialog.getByRole("button", { name: "Release flight LH82" }));

    await expect(args.release).toHaveBeenCalledWith(flight.id);
    await expect(args.cancel).not.toHaveBeenCalled();
  },
};

export const ReleasingWithTheKeyboard: Story = {
  parameters: {
    docs: { description: { story: "Releasing is a routine confirm, so it also takes ⌘↵ (Ctrl↵ off Apple devices)." } },
  },
  play: async ({ canvasElement, args }) => {
    await openedDialog(canvasElement, "Release flight");
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(args.release).toHaveBeenCalledWith(flight.id);
  },
};

export const KeepingItInPlanning: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations want to change something first: Cancel and Escape both close it and the flight stays as it was.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Release flight");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.release).not.toHaveBeenCalled();
  },
};
