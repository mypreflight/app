import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { FlightServiceType } from "~/features/flight";
import { UpdateServiceTypeModal } from "~/features/flight/components/Modal/UpdateServiceTypeModal";
import { plannedFlight, plannedFreighter } from "../../fixtures/operationsFlight";
import { openedDialog } from "../../support/modal";

const passengerFlight = plannedFlight();
const freighter = plannedFreighter();

const meta = {
  title: "Operations/Flight/Change service type",
  component: UpdateServiceTypeModal,
  args: {
    flight: passengerFlight,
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
          "Opens from the service type button in the header of a flight's Operations pages, until the flight is released to the pilot. It holds the flight's current service type, Passenger or Cargo, each with how the turnaround is described for it, and saves the one chosen.",
      },
    },
  },
} satisfies Meta<typeof UpdateServiceTypeModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TurningIntoAFreighter: Story = {
  parameters: {
    docs: {
      description: {
        story: "LH82 is planned as a passenger flight and Operations turn it into a cargo flight.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change service type");
    const passenger = dialog.getByRole("radio", { name: "Passenger" });
    const cargo = dialog.getByRole("radio", { name: "Cargo" });

    await expect(passenger).toBeChecked();
    await expect(passenger).toHaveAccessibleDescription(
      "Flight carries passengers. Turnaround is described as boarding and offboarding.",
    );
    await expect(cargo).toHaveAccessibleDescription(
      "Flight carries freight only. Turnaround is described as loading and unloading.",
    );

    await userEvent.click(dialog.getByText("Cargo"));
    await expect(cargo).toBeChecked();
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await expect(args.update).toHaveBeenCalledWith(passengerFlight.id, FlightServiceType.Cargo);
  },
};

export const FreighterWithTheKeyboard: Story = {
  args: { flight: freighter },
  parameters: {
    docs: {
      description: {
        story:
          "AA2021 is planned as a freighter, so Cargo is chosen when it opens. Operations pick Passenger and save with ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change service type");
    await expect(dialog.getByRole("radio", { name: "Cargo" })).toBeChecked();

    await userEvent.click(dialog.getByRole("radio", { name: "Passenger" }));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(args.update).toHaveBeenCalledWith(freighter.id, FlightServiceType.Passenger);
  },
};

export const SavingUnchanged: Story = {
  parameters: {
    docs: {
      description: {
        story: "Saving without choosing another type sends the type the flight already has.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change service type");
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await expect(args.update).toHaveBeenCalledWith(passengerFlight.id, FlightServiceType.Passenger);
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: {
      description: { story: "Operations picked Cargo, then Cancel and Escape both close it without saving." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change service type");
    await userEvent.click(dialog.getByRole("radio", { name: "Cargo" }));
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.update).not.toHaveBeenCalled();
  },
};
