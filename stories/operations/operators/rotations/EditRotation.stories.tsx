import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { EditRotationModal } from "~/features/rotation/components/EditRotationModal";
import { alanDoe, michaelDoe } from "../../../fixtures/fleet";
import { withApi } from "../../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

const NAME = "BOS-PHL-JFK-BOS 2026-12-16";

const currentPilot = fn(async () => alanDoe);
const nextPilot = fn(async () => michaelDoe);
const noSuchPilot = fn(async () => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  throw [];
});

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

function licenseField(dialog: Dialog) {
  const [, license] = dialog.getAllByRole("textbox");

  return license;
}

async function loadedDialog(canvasElement: HTMLElement) {
  const dialog = await openedDialog(canvasElement, "Edit rotation");
  await dialog.findByText("Alan Doe");

  return dialog;
}

const meta = {
  title: "Operations/Operators/Rotations/Edit rotation",
  component: EditRotationModal,
  decorators: [withApi({ userService: { fetchUserById: currentPilot, fetchUserByLicenseId: nextPilot } })],
  args: {
    name: NAME,
    pilotId: alanDoe.id,
    onSave: fn(async () => true),
    onClose: fn(),
  },
  argTypes: {
    onSave: { control: false },
    onClose: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Edit under a draft rotation's route on its page, or Change on its Captain card, for Operations. It holds the rotation's name and its pilot, shown by name and license ID, and saves both. Once the rotation is ready, neither can change.",
      },
    },
  },
} satisfies Meta<typeof EditRotationModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Renaming: Story = {
  parameters: {
    docs: {
      description: {
        story: "The rotation moved a day, so Operations rename it. The pilot stays Alan Doe.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    await expect(currentPilot).toHaveBeenCalledWith(alanDoe.id);
    await expect(licenseField(dialog)).toHaveValue("UK-34560");

    const name = dialog.getByRole("textbox", { name: /^Rotation name/ });
    await expect(name).toHaveValue(NAME);
    await userEvent.clear(name);
    await userEvent.type(name, "BOS-PHL-JFK-BOS 2026-12-17");
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() =>
      expect(args.onSave).toHaveBeenCalledWith({ name: "BOS-PHL-JFK-BOS 2026-12-17", pilotId: alanDoe.id }),
    );
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
};

export const ChangingThePilot: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Alan Doe can't fly it. Operations clear him, type Michael Doe's license ID and save with ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: "Clear selected pilot" }));
    await expect(dialog.queryByText("Alan Doe")).toBeNull();

    await userEvent.type(licenseField(dialog), "UK-98540");
    await expect(await dialog.findByText("Michael Doe")).toBeInTheDocument();
    await expect(nextPilot).toHaveBeenCalledWith("UK-98540");

    await pressConfirmShortcut(canvasElement);

    await waitFor(() => expect(args.onSave).toHaveBeenCalledWith({ name: NAME, pilotId: michaelDoe.id }));
  },
};

export const UnknownLicense: Story = {
  decorators: [withApi({ userService: { fetchUserById: currentPilot, fetchUserByLicenseId: noSuchPilot } })],
  parameters: {
    docs: {
      description: {
        story: "The license ID typed belongs to no pilot, so the field says to check it with the pilot.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    const license = licenseField(dialog);
    await userEvent.clear(license);
    await userEvent.type(license, "UK-00000");

    await expect(
      await dialog.findByText("No pilot holds this license ID. Check the ID with the pilot"),
    ).toBeInTheDocument();
    await expect(dialog.queryByText("Alan Doe")).toBeNull();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

export const PilotRequired: Story = {
  parameters: {
    docs: {
      description: { story: "The pilot was cleared and no other found, so saving asks for one and nothing is sent." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: "Clear selected pilot" }));
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Find the pilot by license ID or email")).toBeVisible());
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  args: { onSave: fn(async () => false) },
  parameters: {
    docs: {
      description: {
        story:
          "The API refused the change, because the rotation was marked ready meanwhile. The page's toast says why and the dialog stays open.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() => expect(args.onSave).toHaveBeenCalledWith({ name: NAME, pilotId: alanDoe.id }));
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(dialog.getByRole("button", { name: /^Save changes/ })).toBeEnabled();
  },
};

export const KeepingItAsItIs: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without saving." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.onClose).toHaveBeenCalledTimes(2);
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};
