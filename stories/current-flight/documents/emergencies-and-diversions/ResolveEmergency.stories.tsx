import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { ResolveEmergencyConfirmModal } from "~/features/emergency/components/ResolveEmergencyConfirmModal";
import type { Emergency } from "~/features/emergency/model/emergency.model";
import { type Flight, FlightStatus } from "~/features/flight";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { engineShutdown } from "../../../fixtures/abnormal";
import { flightFixture, trackedFlight } from "../../../fixtures/flights";
import { openedDialog } from "../../../support/modal";

type ResolveArgs = {
  flight: Flight;
  emergency: Emergency;
  resolveEmergency: (emergencyId: string) => Promise<void>;
  close: () => void;
};

const alreadyResolved = { statusCode: 422, message: "This emergency has already been resolved." };

const meta = {
  title: "Current flight/Documents/Emergencies and diversions/Resolve emergency",
  render: ({ flight, emergency, resolveEmergency, close }) => (
    <TrackedFlightContext.Provider
      value={{ ...trackedFlight(flight), emergencies: [emergency], activeEmergency: emergency, resolveEmergency }}
    >
      <ResolveEmergencyConfirmModal emergency={emergency} close={close} />
    </TrackedFlightContext.Provider>
  ),
  args: {
    flight: flightFixture({ status: FlightStatus.InCruise }),
    emergency: engineShutdown,
    resolveEmergency: fn(async () => {}),
    close: fn(),
  },
  argTypes: {
    flight: { control: false },
    emergency: { control: false },
    resolveEmergency: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Mark resolved on the active emergency in the flight's Emergencies and diversions document, for the pilot,
whenever an emergency is active, also after on-block. The flight can't be closed while one is.

Resolving ends the emergency for good: it stays in the flight's history with the time and the pilot's name, and can't
be edited afterwards. The confirm is red, so it never takes ⌘↵.
`,
      },
    },
  },
} satisfies Meta<ResolveArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirming: Story = {
  parameters: {
    docs: {
      description: {
        story: "The engine shutdown is under control in cruise, and the pilot marks the emergency resolved.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Resolve emergency");
    await expect(dialog.getByText(/stays in history with the time and your name/)).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.resolveEmergency).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Mark resolved" }));

    await waitFor(() => expect(args.resolveEmergency).toHaveBeenCalledWith(engineShutdown.id));
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const AfterOnBlock: Story = {
  args: { flight: flightFixture({ status: FlightStatus.OnBlock }) },
  parameters: {
    docs: {
      description: {
        story: "The aircraft is on the stand with the emergency still active, which keeps the flight from closing.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Resolve emergency");
    await userEvent.click(dialog.getByRole("button", { name: "Mark resolved" }));

    await waitFor(() => expect(args.resolveEmergency).toHaveBeenCalledWith(engineShutdown.id));
    await waitFor(() => expect(args.close).toHaveBeenCalledTimes(1));
  },
};

export const KeepingItActive: Story = {
  parameters: {
    docs: {
      description: { story: "The pilot changed their mind: Cancel and Escape both close it and the emergency stays." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Resolve emergency");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.resolveEmergency).not.toHaveBeenCalled();
  },
};

export const Resolving: Story = {
  args: { resolveEmergency: fn(() => new Promise<void>(() => {})) },
  parameters: {
    docs: {
      description: { story: "The API hasn't answered yet, so neither button can be pressed again." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Resolve emergency");
    await userEvent.click(dialog.getByRole("button", { name: "Mark resolved" }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Mark resolved/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(args.resolveEmergency).toHaveBeenCalledTimes(1);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const AlreadyResolved: Story = {
  args: {
    resolveEmergency: fn(async () => {
      throw alreadyResolved;
    }),
  },
  parameters: {
    docs: {
      description: {
        story:
          "Someone resolved it a moment earlier, so the API refuses. The dialog stays open with its buttons back, and the message goes to a toast.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Resolve emergency");
    await userEvent.click(dialog.getByRole("button", { name: "Mark resolved" }));

    await waitFor(() => expect(args.resolveEmergency).toHaveBeenCalledWith(engineShutdown.id));
    await waitFor(() => expect(dialog.getByRole("button", { name: "Mark resolved" })).toBeEnabled());
    await expect(args.close).not.toHaveBeenCalled();
  },
};
