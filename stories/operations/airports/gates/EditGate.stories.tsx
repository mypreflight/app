import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { EditGateModal } from "~/features/gate/components/EditGateModal";
import { type Gate, GateCategory } from "~/features/gate/model/gate.model";
import { frankfurt, frankfurtGate, frankfurtStand, frankfurtTerminals } from "../../../fixtures/frankfurt";
import { withApi } from "../../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

const saved = fn(async () => frankfurtGate);
const refused = fn(async (): Promise<Gate> => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { name: ["Gate B42 already exists in this terminal."] },
  };
});

const unanswered = fn(() => new Promise<never>(() => {}));

const meta = {
  title: "Operations/Airports/Gates/Edit gate",
  component: EditGateModal,
  decorators: [withApi({ gateService: { update: saved } })],
  args: {
    airport: frankfurt,
    gate: frankfurtGate,
    terminals: frankfurtTerminals,
    parkingPositions: [frankfurtStand],
    close: fn(),
  },
  argTypes: {
    airport: { control: false },
    gate: { control: false },
    terminals: { control: false },
    parkingPositions: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from a gate's edit link on an airport's Gates page, for Operations. It holds the gate's terminal, name, category, the stand it serves and its position on the map, and saves them all at once.",
      },
    },
  },
} satisfies Meta<typeof EditGateModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Saving: Story = {
  parameters: {
    docs: { description: { story: "Operations move gate B42 to the Schengen area and save." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit gate B42");
    await expect(dialog.getByRole("textbox", { name: /Gate name/ })).toHaveValue("B42");

    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Category/ }), GateCategory.Schengen);
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(
        frankfurt.id,
        frankfurtGate.id,
        expect.objectContaining({ name: "B42", category: GateCategory.Schengen }),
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
    const _dialog = await openedDialog(canvasElement, "Edit gate B42");
    await pressConfirmShortcut(canvasElement);

    await waitFor(() => expect(saved).toHaveBeenCalledWith(frankfurt.id, frankfurtGate.id, expect.anything()));
  },
};

export const NameRequired: Story = {
  parameters: {
    docs: { description: { story: "The gate name was cleared, so the form says so and nothing is sent." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit gate B42");
    await userEvent.clear(dialog.getByRole("textbox", { name: /Gate name/ }));
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Name is required")).toBeVisible());
    await expect(saved).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  decorators: [withApi({ gateService: { update: refused } })],
  parameters: {
    docs: {
      description: { story: "The API refused the name, so the dialog stays open and says why under the field." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit gate B42");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Gate B42 already exists in this terminal.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [withApi({ gateService: { update: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered the save yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit gate B42");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(
      frankfurt.id,
      frankfurtGate.id,
      expect.objectContaining({ name: "B42" }),
    );
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it and leave the gate as it was." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit gate B42");
    await userEvent.type(dialog.getByRole("textbox", { name: /Gate name/ }), "A");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(saved).not.toHaveBeenCalled();
  },
};
