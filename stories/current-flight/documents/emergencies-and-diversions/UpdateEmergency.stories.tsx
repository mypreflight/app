import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { UpdateEmergencyModal } from "~/features/emergency/components/UpdateEmergencyModal";
import {
  DangerousGoodsClass,
  type Emergency,
  EmergencyIntention,
  EmergencySquawk,
  EmergencyUrgency,
} from "~/features/emergency/model/emergency.model";
import type { UpdateEmergencyRequest } from "~/features/emergency/request";
import { type Flight, FlightStatus } from "~/features/flight";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { engineShutdown } from "../../../fixtures/abnormal";
import { flightFixture, trackedFlight } from "../../../fixtures/flights";
import { openedDialog } from "../../../support/modal";

type UpdateArgs = {
  flight: Flight;
  emergency: Emergency;
  updateEmergency: (emergencyId: string, body: UpdateEmergencyRequest) => Promise<void>;
  close: () => void;
};

const fuelEndurance = /^Fuel endurance/;

const alreadyResolved = { statusCode: 422, message: "This emergency has already been resolved." };

const filedAsDeclared = {
  urgency: engineShutdown.urgency,
  threatLevel: engineShutdown.threatLevel,
  category: engineShutdown.category,
  intention: engineShutdown.intention,
  lastKnownPosition: engineShutdown.lastKnownPosition,
  fuelEnduranceMinutes: engineShutdown.fuelEnduranceMinutes,
  dangerousGoodsOnBoard: engineShutdown.dangerousGoodsOnBoard,
  freeText: engineShutdown.freeText,
};

const meta = {
  title: "Current flight/Documents/Emergencies and diversions/Update emergency",
  render: ({ flight, emergency, updateEmergency, close }) => (
    <TrackedFlightContext.Provider
      value={{ ...trackedFlight(flight), emergencies: [emergency], activeEmergency: emergency, updateEmergency }}
    >
      <UpdateEmergencyModal emergency={emergency} close={close} />
    </TrackedFlightContext.Provider>
  ),
  args: {
    flight: flightFixture({ status: FlightStatus.InCruise }),
    emergency: engineShutdown,
    updateEmergency: fn(async () => {}),
    close: fn(),
  },
  argTypes: {
    flight: { control: false },
    emergency: { control: false },
    updateEmergency: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Edit on the active emergency in the flight's Emergencies and diversions document, for the pilot, while the
emergency is active. Once it is resolved it is history and can't be edited.

It holds the declaration as it stands, field for field as Declare emergency asks for it, and saves the whole of it
again as the situation evolves, with the position it was declared at as stored. Souls on board and the time of the
declaration are not part of it.
`,
      },
    },
  },
} satisfies Meta<UpdateArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Escalating: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The engine shut down under PAN-PAN with no squawk. The crew upgrade it to MAYDAY, squawk 7700 and ask for an immediate landing with 90 minutes of fuel left.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update emergency");
    await expect(dialog.getByRole("combobox", { name: /^Urgency/ })).toHaveValue(EmergencyUrgency.PanPan);
    await expect(dialog.getByRole("combobox", { name: /^Squawk/ })).toHaveValue("");
    await expect(dialog.getByRole("spinbutton", { name: fuelEndurance })).toHaveValue(140);
    await expect(dialog.getByRole("checkbox", { name: "Class 9 — Miscellaneous" })).toBeChecked();
    await expect(dialog.getByRole("textbox", { name: /^Description/ })).toHaveValue(engineShutdown.freeText);

    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Urgency/ }), EmergencyUrgency.Mayday);
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Squawk/ }), EmergencySquawk.Distress);
    await userEvent.selectOptions(
      dialog.getByRole("combobox", { name: /^Pilot intention/ }),
      EmergencyIntention.ImmediateLanding,
    );
    await userEvent.clear(dialog.getByRole("spinbutton", { name: fuelEndurance }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: fuelEndurance }), "90");
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() =>
      expect(args.updateEmergency).toHaveBeenCalledWith(engineShutdown.id, {
        ...filedAsDeclared,
        urgency: EmergencyUrgency.Mayday,
        squawk: EmergencySquawk.Distress,
        intention: EmergencyIntention.ImmediateLanding,
        fuelEnduranceMinutes: 90,
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const WithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Fuel leaking from the failed engine's side: the pilot ticks flammable liquids, squawks 7700 and saves with ⌘↵ (Ctrl↵ off Apple devices) from the description.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update emergency");
    await userEvent.click(dialog.getByRole("checkbox", { name: "Class 3 — Flammable liquids" }));
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Squawk/ }), EmergencySquawk.Distress);
    await userEvent.clear(dialog.getByRole("spinbutton", { name: fuelEndurance }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: fuelEndurance }), "110");
    await userEvent.click(dialog.getByRole("textbox", { name: /^Description/ }));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() =>
      expect(args.updateEmergency).toHaveBeenCalledWith(engineShutdown.id, {
        ...filedAsDeclared,
        squawk: EmergencySquawk.Distress,
        fuelEnduranceMinutes: 110,
        dangerousGoodsOnBoard: [DangerousGoodsClass.Class9Miscellaneous, DangerousGoodsClass.Class3FlammableLiquids],
      }),
    );
  },
};

export const StillWithoutSquawk: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The engine stays shut down and no squawk was ever set. The crew only bring the fuel endurance down to 120 minutes, so the squawk stays on none and the update goes out without one, at the position the emergency was declared.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update emergency");
    await expect(dialog.getByRole("combobox", { name: /^Squawk/ })).toHaveValue("");
    await userEvent.clear(dialog.getByRole("spinbutton", { name: fuelEndurance }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: fuelEndurance }), "120");
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() =>
      expect(args.updateEmergency).toHaveBeenCalledWith(engineShutdown.id, {
        ...filedAsDeclared,
        squawk: null,
        fuelEnduranceMinutes: 120,
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const DescriptionTooShort: Story = {
  parameters: {
    docs: {
      description: {
        story: "The description was cut down to two letters, so the form asks for more and sends nothing.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update emergency");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Squawk/ }), EmergencySquawk.Distress);
    await userEvent.clear(dialog.getByRole("textbox", { name: /^Description/ }));
    await userEvent.type(dialog.getByRole("textbox", { name: /^Description/ }), "ok");
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Give more detail (at least 3 characters)")).toBeVisible());
    await expect(args.updateEmergency).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const ResolvedMeanwhile: Story = {
  args: {
    updateEmergency: fn(async () => {
      throw alreadyResolved;
    }),
  },
  parameters: {
    docs: {
      description: {
        story:
          "The emergency was resolved a moment earlier, so the API refuses the edit. The dialog stays open with the changes, and the message goes to a toast.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update emergency");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Squawk/ }), EmergencySquawk.RadioFailure);
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() =>
      expect(args.updateEmergency).toHaveBeenCalledWith(
        engineShutdown.id,
        expect.objectContaining({ squawk: EmergencySquawk.RadioFailure }),
      ),
    );
    await expect(dialog.getByRole("combobox", { name: /^Squawk/ })).toHaveValue(EmergencySquawk.RadioFailure);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const KeepingItAsIs: Story = {
  parameters: {
    docs: {
      description: { story: "The pilot changed their mind: Cancel and Escape both close it without saving." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update emergency");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.updateEmergency).not.toHaveBeenCalled();
  },
};
