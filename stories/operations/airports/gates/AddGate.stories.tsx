import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { CreateGateModal } from "~/features/gate/components/CreateGateModal";
import { GateCategory } from "~/features/gate/model/gate.model";
import { frankfurt, frankfurtGate, frankfurtStand, frankfurtTerminals } from "../../../fixtures/frankfurt";
import { withApi } from "../../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

const [terminal1] = frankfurtTerminals;

const created = fn(async () => ({ ...frankfurtGate, id: "a4c2e8f6-1b3d-4e5f-8a7b-9c0d1e2f3a4b", name: "B44" }));
const refused = fn(async () => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { name: ["Gate B44 already exists in this terminal."] },
  };
});
const unanswered = fn(() => new Promise<never>(() => {}));

const meta = {
  title: "Operations/Airports/Gates/Add gate",
  component: CreateGateModal,
  decorators: [withApi({ gateService: { createNew: created } })],
  args: {
    airport: frankfurt,
    terminals: frankfurtTerminals,
    parkingPositions: [frankfurtStand],
    close: fn(),
  },
  argTypes: {
    airport: { control: false },
    terminals: { control: false },
    parkingPositions: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Add gate on an airport's Gates page, for Operations, once the airport has a terminal. A gate belongs to a terminal and has a name and a category; the stand it serves and its position on the map are optional. It starts at the first terminal as a Schengen gate serving no stand.",
      },
    },
  },
} satisfies Meta<typeof CreateGateModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Creating: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations add B44, a non-Schengen gate in T1 boarding onto stand B42.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add gate");
    await expect(dialog.getByRole("combobox", { name: /Terminal/ })).toHaveValue(terminal1.id);
    await expect(dialog.getByRole("combobox", { name: /Served parking stand/ })).toHaveValue("");

    await userEvent.type(dialog.getByRole("textbox", { name: /Gate name/ }), "B44");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Category/ }), GateCategory.NonSchengen);
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Served parking stand/ }), "B42");
    await userEvent.click(dialog.getByRole("button", { name: /Create gate/ }));

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith(frankfurt.id, {
        terminalId: terminal1.id,
        name: "B44",
        category: GateCategory.NonSchengen,
        parkingPositionId: frankfurtStand.id,
        coordinates: null,
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const CreatingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story: "A routine create also takes ⌘↵ (Ctrl↵ off Apple devices). Left as it opened, the gate serves no stand.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Add gate");
    await userEvent.type(dialog.getByRole("textbox", { name: /Gate name/ }), "B44");
    await pressConfirmShortcut(canvasElement);

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith(frankfurt.id, {
        terminalId: terminal1.id,
        name: "B44",
        category: GateCategory.Schengen,
        parkingPositionId: null,
        coordinates: null,
      }),
    );
  },
};

export const NameRequired: Story = {
  parameters: {
    docs: {
      description: { story: "Create was pressed without a gate name, so the form says so and nothing is sent." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add gate");
    await userEvent.click(dialog.getByRole("button", { name: /Create gate/ }));

    await waitFor(() => expect(dialog.getByText("Name is required")).toBeVisible());
    await expect(dialog.getByRole("textbox", { name: /Gate name/ })).toHaveFocus();
    await expect(created).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  decorators: [withApi({ gateService: { createNew: refused } })],
  parameters: {
    docs: {
      description: {
        story: "T1 already has a B44, so the API refuses and the dialog says why under the gate name.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add gate");
    await userEvent.type(dialog.getByRole("textbox", { name: /Gate name/ }), "B44");
    await userEvent.click(dialog.getByRole("button", { name: /Create gate/ }));

    await waitFor(() => expect(dialog.getByText("Gate B44 already exists in this terminal.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [withApi({ gateService: { createNew: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add gate");
    await userEvent.type(dialog.getByRole("textbox", { name: /Gate name/ }), "B44");
    await userEvent.click(dialog.getByRole("button", { name: /Create gate/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(frankfurt.id, expect.objectContaining({ name: "B44" }));
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it without creating anything." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add gate");
    await userEvent.type(dialog.getByRole("textbox", { name: /Gate name/ }), "B44");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(created).not.toHaveBeenCalled();
  },
};
