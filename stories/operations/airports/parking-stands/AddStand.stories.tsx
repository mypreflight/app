import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { CreateParkingPositionModal } from "~/features/parking-position/components/CreateParkingPositionModal";
import {
  BridgeAvailability,
  DeicingCapability,
  FuelingOption,
  GateLocation,
  GroundUnitAvailability,
  NoiseSensitivity,
  ParkingAssistance,
  ParkingPositionType,
  ParkingSpotType,
  StairsBoarding,
} from "~/features/parking-position/model/parkingPosition.model";
import { frankfurt, frankfurtStand, frankfurtTerminals } from "../../../fixtures/frankfurt";
import { withApi } from "../../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

const [terminal1, terminal2] = frankfurtTerminals;

const created = fn(async () => ({ ...frankfurtStand, id: "3e9b6f12-7a4d-4c80-b5e1-2f6a8d0c4b97", name: "V 152" }));
const refused = fn(async () => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { name: ["Parking stand V 152 already exists at this airport."] },
  };
});
const unanswered = fn(() => new Promise<never>(() => {}));

const meta = {
  title: "Operations/Airports/Parking stands/Add stand",
  component: CreateParkingPositionModal,
  decorators: [withApi({ parkingPositionService: { createNew: created } })],
  args: {
    airport: frankfurt,
    terminals: frankfurtTerminals,
    duplicateOf: null,
    close: fn(),
  },
  argTypes: {
    airport: { control: false },
    terminals: { control: false },
    duplicateOf: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Add parking stand on an airport's Parking stands page, for Operations, once the airport has a terminal. A new stand starts at the first terminal as a straight-in passenger stand at a gate, with no services, and only its name is left to fill in. Duplicate on a stand opens the same form as a copy of that stand, every field and the position included, with the name left blank, so a row of identical stands is quick to add.",
      },
    },
  },
} satisfies Meta<typeof CreateParkingPositionModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Creating: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations add V152, a remote stand in Frankfurt's T2 area, boarded by stairs and bus, guided in by a marshaller and fuelled by truck.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add parking stand");
    await expect(dialog.getByRole("combobox", { name: /Terminal/ })).toHaveValue(terminal1.id);

    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Terminal/ }), terminal2.id);
    await userEvent.type(dialog.getByRole("textbox", { name: /^Name/ }), "V 152");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Parking location/ }), GateLocation.Remote);
    await userEvent.selectOptions(
      dialog.getByRole("combobox", { name: /Stairs boarding/ }),
      StairsBoarding.WithBusTransport,
    );
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Assistance/ }), ParkingAssistance.Marshaller);
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Fueling/ }), FuelingOption.Truck);
    await userEvent.click(dialog.getByRole("button", { name: /Create parking stand/ }));

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith(frankfurt.id, {
        terminalId: terminal2.id,
        name: "V 152",
        bridge: BridgeAvailability.No,
        stairs: StairsBoarding.WithBusTransport,
        deicing: DeicingCapability.No,
        deicingDescription: null,
        gpu: GroundUnitAvailability.No,
        pca: GroundUnitAvailability.No,
        type: ParkingPositionType.StraightIn,
        spotType: ParkingSpotType.Passenger,
        assistance: ParkingAssistance.Marshaller,
        location: GateLocation.Remote,
        noiseSensitivity: NoiseSensitivity.No,
        noiseSensitivityText: null,
        noiseSensitivityStartTime: null,
        noiseSensitivityEndTime: null,
        fuelingOptions: FuelingOption.Truck,
        maxWingspan: null,
        coordinates: null,
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const CreatingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: { story: "A routine create also takes ⌘↵ (Ctrl↵ off Apple devices)." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Add parking stand");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Name/ }), "V 152");
    await pressConfirmShortcut(canvasElement);

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith(
        frankfurt.id,
        expect.objectContaining({ terminalId: terminal1.id, name: "V 152", maxWingspan: null }),
      ),
    );
  },
};

export const NameRequired: Story = {
  parameters: {
    docs: {
      description: { story: "Create was pressed without a name, so the form says so and nothing is sent." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add parking stand");
    await userEvent.click(dialog.getByRole("button", { name: /Create parking stand/ }));

    await waitFor(() => expect(dialog.getByText("Name is required")).toBeVisible());
    await expect(dialog.getByRole("textbox", { name: /^Name/ })).toHaveFocus();
    await expect(created).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Duplicating: Story = {
  args: { duplicateOf: frankfurtStand },
  parameters: {
    docs: {
      description: {
        story:
          "Operations duplicate B42 to add B43 beside it. Everything B42 has comes across, its position too, and the copy can't be created until it has a name of its own.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Duplicate stand B 42");
    await expect(dialog.getByRole("textbox", { name: /^Name/ })).toHaveValue("");
    await expect(dialog.getByRole("combobox", { name: /Jet bridge/ })).toHaveValue(BridgeAvailability.Yes);
    await expect(dialog.getByRole("spinbutton", { name: /Max wingspan/ })).toHaveValue(65);

    await userEvent.click(dialog.getByRole("button", { name: /Create parking stand/ }));
    await waitFor(() => expect(dialog.getByText("Name is required")).toBeVisible());
    await expect(created).not.toHaveBeenCalled();

    await userEvent.type(dialog.getByRole("textbox", { name: /^Name/ }), "B 43");
    await userEvent.click(dialog.getByRole("button", { name: /Create parking stand/ }));

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith(frankfurt.id, {
        terminalId: frankfurtStand.terminalId,
        name: "B 43",
        bridge: frankfurtStand.bridge,
        stairs: frankfurtStand.stairs,
        deicing: frankfurtStand.deicing,
        deicingDescription: null,
        gpu: frankfurtStand.gpu,
        pca: frankfurtStand.pca,
        type: frankfurtStand.type,
        spotType: frankfurtStand.spotType,
        assistance: frankfurtStand.assistance,
        location: frankfurtStand.location,
        noiseSensitivity: frankfurtStand.noiseSensitivity,
        noiseSensitivityText: null,
        noiseSensitivityStartTime: null,
        noiseSensitivityEndTime: null,
        fuelingOptions: frankfurtStand.fuelingOptions,
        maxWingspan: 65,
        coordinates: frankfurtStand.coordinates,
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const Refused: Story = {
  decorators: [withApi({ parkingPositionService: { createNew: refused } })],
  parameters: {
    docs: {
      description: {
        story: "Frankfurt already has a V152, so the API refuses and the dialog says why under the name.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add parking stand");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Name/ }), "V 152");
    await userEvent.click(dialog.getByRole("button", { name: /Create parking stand/ }));

    await waitFor(() => expect(dialog.getByText("Parking stand V 152 already exists at this airport.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [withApi({ parkingPositionService: { createNew: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add parking stand");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Name/ }), "V 152");
    await userEvent.click(dialog.getByRole("button", { name: /Create parking stand/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(frankfurt.id, expect.objectContaining({ name: "V 152" }));
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it without creating anything." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add parking stand");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Name/ }), "V 152");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(created).not.toHaveBeenCalled();
  },
};
