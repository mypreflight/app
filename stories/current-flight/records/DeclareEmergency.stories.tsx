import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { DeclareEmergencyModal } from "~/features/emergency/components/DeclareEmergencyModal";
import {
  DangerousGoodsClass,
  EmergencyCategory,
  EmergencyIntention,
  EmergencySquawk,
  EmergencyThreatLevel,
  EmergencyUrgency,
} from "~/features/emergency/model/emergency.model";
import type { DeclareEmergencyRequest } from "~/features/emergency/request";
import { type Flight, FlightStatus } from "~/features/flight";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { flightFixture, trackedFlight } from "../../fixtures/flights";
import { openedDialog } from "../../support/modal";

type DeclareArgs = {
  flight: Flight;
  declareEmergency: (body: DeclareEmergencyRequest) => Promise<void>;
  close: () => void;
};

const fuelEndurance = /^Fuel endurance/;

const outsideWindow = {
  statusCode: 422,
  message: "Emergency can only be declared between off-block and on-block reports.",
};

const meta = {
  title: "Current flight/Records/Declare emergency",
  render: ({ flight, declareEmergency, close }) => (
    <TrackedFlightContext.Provider value={{ ...trackedFlight(flight), declareEmergency }}>
      <DeclareEmergencyModal close={close} />
    </TrackedFlightContext.Provider>
  ),
  args: {
    flight: flightFixture({ status: FlightStatus.InCruise }),
    declareEmergency: fn(async () => {}),
    close: fn(),
  },
  argTypes: {
    flight: { control: false },
    declareEmergency: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Declare emergency on the flight page's bottom bar, and from the Emergencies and diversions document, for
the pilot, from off-block until on-block while no emergency is active. A flight carries one active emergency at a
time.

- **Urgency.** PAN-PAN, MAYDAY, or silent for one kept inside the company. PAN-PAN is the default.
- **Category and threat level.** The ATA chapter or kind of event, and how bad it is.
- **Squawk.** None, the default, or 7700, 7600 for a radio failure or 7500 for unlawful interference.
- **Intention, fuel endurance, dangerous goods and description.** What the crew will do, how long the fuel lasts, the
  classes of dangerous goods aboard and a description, at least 3 characters.

The confirm is red, so it never takes ⌘↵.
`,
      },
    },
  },
} satisfies Meta<DeclareArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Mayday: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "An engine fire in cruise: MAYDAY at a critical threat, squawking 7700 and returning to Boston, with flammable liquids in the hold.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Declare emergency");

    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Urgency/ }), EmergencyUrgency.Mayday);
    await userEvent.selectOptions(
      dialog.getByRole("combobox", { name: /^Threat level/ }),
      EmergencyThreatLevel.Critical,
    );
    await userEvent.selectOptions(
      dialog.getByRole("combobox", { name: /^Category/ }),
      EmergencyCategory.Ata26FireProtection,
    );
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Squawk/ }), EmergencySquawk.Distress);
    await userEvent.selectOptions(
      dialog.getByRole("combobox", { name: /^Pilot intention/ }),
      EmergencyIntention.Return,
    );
    await userEvent.clear(dialog.getByRole("spinbutton", { name: fuelEndurance }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: fuelEndurance }), "95");
    await userEvent.click(dialog.getByRole("checkbox", { name: "Class 3 — Flammable liquids" }));
    await userEvent.type(
      dialog.getByRole("textbox", { name: /^Description/ }),
      "Engine #2 fire warning, ECAM actions completed, returning to BOS.",
    );

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.declareEmergency).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Declare emergency" }));

    await waitFor(() =>
      expect(args.declareEmergency).toHaveBeenCalledWith({
        urgency: EmergencyUrgency.Mayday,
        threatLevel: EmergencyThreatLevel.Critical,
        category: EmergencyCategory.Ata26FireProtection,
        squawk: EmergencySquawk.Distress,
        intention: EmergencyIntention.Return,
        lastKnownPosition: null,
        fuelEnduranceMinutes: 95,
        dangerousGoodsOnBoard: [DangerousGoodsClass.Class3FlammableLiquids],
        freeText: "Engine #2 fire warning, ECAM actions completed, returning to BOS.",
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
    await expect(args.declareEmergency).toHaveBeenCalledTimes(1);
  },
};

export const PanPanMedical: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A passenger is taken ill. The dialog opens on PAN-PAN at a medium threat with no squawk; the pilot keeps the urgency, squawks 7700 and diverts.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Declare emergency");
    await expect(dialog.getByRole("combobox", { name: /^Urgency/ })).toHaveValue(EmergencyUrgency.PanPan);
    await expect(dialog.getByRole("combobox", { name: /^Threat level/ })).toHaveValue(EmergencyThreatLevel.Medium);
    await expect(dialog.getByRole("combobox", { name: /^Squawk/ })).toHaveValue("");
    await expect(dialog.getByRole("combobox", { name: /^Pilot intention/ })).toHaveValue(EmergencyIntention.Continue);

    await userEvent.selectOptions(
      dialog.getByRole("combobox", { name: /^Category/ }),
      EmergencyCategory.MedicalEmergency,
    );
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Squawk/ }), EmergencySquawk.Distress);
    await userEvent.selectOptions(
      dialog.getByRole("combobox", { name: /^Pilot intention/ }),
      EmergencyIntention.Divert,
    );
    await userEvent.clear(dialog.getByRole("spinbutton", { name: fuelEndurance }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: fuelEndurance }), "180");
    await userEvent.type(
      dialog.getByRole("textbox", { name: /^Description/ }),
      "  Passenger in 14C unconscious, doctor on board.  ",
    );
    await userEvent.click(dialog.getByRole("button", { name: "Declare emergency" }));

    await waitFor(() =>
      expect(args.declareEmergency).toHaveBeenCalledWith({
        urgency: EmergencyUrgency.PanPan,
        threatLevel: EmergencyThreatLevel.Medium,
        category: EmergencyCategory.MedicalEmergency,
        squawk: EmergencySquawk.Distress,
        intention: EmergencyIntention.Divert,
        lastKnownPosition: null,
        fuelEnduranceMinutes: 180,
        dangerousGoodsOnBoard: [],
        freeText: "Passenger in 14C unconscious, doctor on board.",
      }),
    );
  },
};

export const SilentUnlawfulInterference: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A security threat the crew keeps silent on the frequency: urgency Silent, squawk 7500, continuing to Philadelphia.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Declare emergency");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Urgency/ }), EmergencyUrgency.Silent);
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Threat level/ }), EmergencyThreatLevel.High);
    await userEvent.selectOptions(
      dialog.getByRole("combobox", { name: /^Category/ }),
      EmergencyCategory.UnlawfulInterference,
    );
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Squawk/ }), EmergencySquawk.Hijack);
    await userEvent.clear(dialog.getByRole("spinbutton", { name: fuelEndurance }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: fuelEndurance }), "120");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Description/ }), "Cockpit door breach attempt.");
    await userEvent.click(dialog.getByRole("button", { name: "Declare emergency" }));

    await waitFor(() =>
      expect(args.declareEmergency).toHaveBeenCalledWith(
        expect.objectContaining({
          urgency: EmergencyUrgency.Silent,
          threatLevel: EmergencyThreatLevel.High,
          category: EmergencyCategory.UnlawfulInterference,
          squawk: EmergencySquawk.Hijack,
          intention: EmergencyIntention.Continue,
        }),
      ),
    );
  },
};

export const WithoutSquawk: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A bird strike in the climb dents the radome but everything still works: PAN-PAN with no squawk set, continuing to Philadelphia. The squawk stays on none and the declaration goes out without one.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Declare emergency");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Category/ }), EmergencyCategory.BirdStrike);
    await expect(dialog.getByRole("combobox", { name: /^Squawk/ })).toHaveValue("");
    await userEvent.clear(dialog.getByRole("spinbutton", { name: fuelEndurance }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: fuelEndurance }), "150");
    await userEvent.type(
      dialog.getByRole("textbox", { name: /^Description/ }),
      "Bird strike on the radome in the climb.",
    );
    await userEvent.click(dialog.getByRole("button", { name: "Declare emergency" }));

    await waitFor(() =>
      expect(args.declareEmergency).toHaveBeenCalledWith({
        urgency: EmergencyUrgency.PanPan,
        threatLevel: EmergencyThreatLevel.Medium,
        category: EmergencyCategory.BirdStrike,
        squawk: null,
        intention: EmergencyIntention.Continue,
        lastKnownPosition: null,
        fuelEnduranceMinutes: 150,
        dangerousGoodsOnBoard: [],
        freeText: "Bird strike on the radome in the climb.",
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const MissingDetails: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot squawks 7700 but gives more fuel endurance than a day holds and a two-letter description, then clears it. The form says what's wrong each time and sends nothing.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Declare emergency");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Squawk/ }), EmergencySquawk.Distress);
    await userEvent.clear(dialog.getByRole("spinbutton", { name: fuelEndurance }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: fuelEndurance }), "1500");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Description/ }), "ok");
    await userEvent.click(dialog.getByRole("button", { name: "Declare emergency" }));

    await waitFor(() => expect(dialog.getByText("Maximum 1440 minutes (24h)")).toBeVisible());
    await expect(dialog.getByText("Give more detail (at least 3 characters)")).toBeVisible();

    await userEvent.clear(dialog.getByRole("textbox", { name: /^Description/ }));
    await waitFor(() => expect(dialog.getByText("Description is required")).toBeVisible());

    await expect(args.declareEmergency).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const AfterOnBlock: Story = {
  args: {
    flight: flightFixture({ status: FlightStatus.TaxiingIn }),
    declareEmergency: fn(async () => {
      throw outsideWindow;
    }),
  },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot declares while taxiing in, but on-block was reported a moment earlier, so the API refuses. The dialog stays open with what they entered, and the message goes to a toast.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Declare emergency");
    await userEvent.selectOptions(
      dialog.getByRole("combobox", { name: /^Category/ }),
      EmergencyCategory.Ata32LandingGear,
    );
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Squawk/ }), EmergencySquawk.Distress);
    await userEvent.type(dialog.getByRole("textbox", { name: /^Description/ }), "Brake overheat on the left gear.");
    await userEvent.click(dialog.getByRole("button", { name: "Declare emergency" }));

    await waitFor(() =>
      expect(args.declareEmergency).toHaveBeenCalledWith(
        expect.objectContaining({ category: EmergencyCategory.Ata32LandingGear }),
      ),
    );
    await expect(dialog.getByRole("textbox", { name: /^Description/ })).toHaveValue("Brake overheat on the left gear.");
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const NotDeclaring: Story = {
  parameters: {
    docs: {
      description: { story: "The pilot changed their mind: Cancel and Escape both close it without declaring." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Declare emergency");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.declareEmergency).not.toHaveBeenCalled();
  },
};
