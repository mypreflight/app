import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { EditParkingPositionModal } from "~/features/parking-position/components/EditParkingPositionModal";
import { DeicingCapability, NoiseSensitivity } from "~/features/parking-position/model/parkingPosition.model";
import { frankfurt, frankfurtStand, frankfurtTerminals } from "../../../fixtures/frankfurt";
import { withApi } from "../../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

const saved = fn(async () => frankfurtStand);
const refused = fn(async () => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { name: ["Parking stand B 42 already exists at this airport."] },
  };
});
const unanswered = fn(() => new Promise<never>(() => {}));

const meta = {
  title: "Operations/Airports/Parking stands/Edit stand",
  component: EditParkingPositionModal,
  decorators: [withApi({ parkingPositionService: { update: saved } })],
  args: {
    airport: frankfurt,
    parkingPosition: frankfurtStand,
    terminals: frankfurtTerminals,
    close: fn(),
  },
  argTypes: {
    airport: { control: false },
    parkingPosition: { control: false },
    terminals: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from a stand's edit link on an airport's Parking stands page, for Operations. It holds everything a crew is briefed on at the stand: its terminal, name and whether it's at a gate or remote, boarding by jet bridge or stairs, how the aircraft parks and is guided in, the largest wingspan it takes, ground power, air and fuel, deicing and any curfew, plus its position on the map. Deicing notes show only while deicing is offered there, and the curfew fields only for a noise-sensitive stand.",
      },
    },
  },
} satisfies Meta<typeof EditParkingPositionModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Saving: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "B42 at Frankfurt becomes noise-sensitive with a curfew from 22:00 to 06:00 UTC. Choosing Yes brings in the curfew fields, and the rest of the stand is saved as it was.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit stand B42");
    await expect(dialog.getByRole("textbox", { name: /^Name/ })).toHaveValue("B 42");
    await expect(dialog.getByRole("spinbutton", { name: /Max wingspan/ })).toHaveValue(65);
    await expect(dialog.queryByRole("textbox", { name: /Curfew start/ })).not.toBeInTheDocument();

    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Noise-sensitive area/ }), NoiseSensitivity.Yes);
    await userEvent.type(dialog.getByRole("textbox", { name: /Curfew start/ }), "22:00");
    await userEvent.type(dialog.getByRole("textbox", { name: /Curfew end/ }), "06:00");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(
        frankfurt.id,
        frankfurtStand.id,
        expect.objectContaining({
          name: "B 42",
          terminalId: frankfurtStand.terminalId,
          bridge: frankfurtStand.bridge,
          maxWingspan: 65,
          coordinates: frankfurtStand.coordinates,
          noiseSensitivity: NoiseSensitivity.Yes,
          noiseSensitivityStartTime: "22:00",
          noiseSensitivityEndTime: "06:00",
          noiseSensitivityText: null,
        }),
      ),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const ChangingTheWingspan: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations lower B42's largest wingspan from 65 m to 52 m, and the stand is saved with the new figure.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit stand B42");
    const wingspan = dialog.getByRole("spinbutton", { name: /Max wingspan/ });
    await userEvent.clear(wingspan);
    await userEvent.type(wingspan, "52");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(
        frankfurt.id,
        frankfurtStand.id,
        expect.objectContaining({ name: "B 42", maxWingspan: 52 }),
      ),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const SavingWithTheKeyboard: Story = {
  parameters: {
    docs: { description: { story: "A routine save also takes ⌘↵ (Ctrl↵ off Apple devices)." } },
  },
  play: async ({ canvasElement }) => {
    const _dialog = await openedDialog(canvasElement, "Edit stand B42");
    await pressConfirmShortcut(canvasElement);

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(
        frankfurt.id,
        frankfurtStand.id,
        expect.objectContaining({ name: "B 42", deicing: DeicingCapability.Possible }),
      ),
    );
  },
};

export const DeicingNotesFollowDeicing: Story = {
  parameters: {
    docs: {
      description: {
        story: "Deicing is possible at B42, so its notes field shows. Setting deicing to No takes the field away.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Edit stand B42");
    await expect(dialog.getByRole("textbox", { name: /Deicing notes/ })).toBeInTheDocument();

    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Deicing/ }), DeicingCapability.No);

    await expect(dialog.queryByRole("textbox", { name: /Deicing notes/ })).not.toBeInTheDocument();
  },
};

export const Invalid: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The wingspan is beyond any stand and the curfew isn't a 24-hour time, so the form says so under each field and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit stand B42");
    const wingspan = dialog.getByRole("spinbutton", { name: /Max wingspan/ });
    await userEvent.clear(wingspan);
    await userEvent.type(wingspan, "120");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Noise-sensitive area/ }), NoiseSensitivity.Yes);
    await userEvent.type(dialog.getByRole("textbox", { name: /Curfew start/ }), "10pm");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Must be a whole number between 1 and 100")).toBeVisible());
    await expect(dialog.getByText("Use 24h HH:mm format")).toBeVisible();
    await expect(saved).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  decorators: [withApi({ parkingPositionService: { update: refused } })],
  parameters: {
    docs: {
      description: { story: "The API refused the name, so the dialog stays open and says why under the field." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit stand B42");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Parking stand B 42 already exists at this airport.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [withApi({ parkingPositionService: { update: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered the save yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit stand B42");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(
      frankfurt.id,
      frankfurtStand.id,
      expect.objectContaining({ name: "B 42" }),
    );
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it and leave the stand as it was." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit stand B42");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Name/ }), "X");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(saved).not.toHaveBeenCalled();
  },
};
