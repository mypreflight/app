import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { useLocation } from "react-router";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { RotationModal } from "~/features/rotation/components/RotationModal";
import { alanDoe, americanAirlines, rotationFixture, SHUTTLE_ROTATION_ID } from "../../../fixtures/fleet";
import { withApi } from "../../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

const NAME = "BOS-PHL-JFK-BOS 2026-12-16";
const NEW_ROTATION_PAGE = `/operators/${americanAirlines.id}/rotations/${SHUTTLE_ROTATION_ID}`;

const created = fn(async () => rotationFixture({ legs: [] }));
const creationRefused = fn(async () => {
  throw { statusCode: 400, message: "The pilot is not a member of the cabin crew." };
});
const pilotFound = fn(async () => alanDoe);
const noSuchPilot = fn(async () => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  throw [];
});

function CurrentPage() {
  const { pathname } = useLocation();

  return <p className="sr-only">{pathname}</p>;
}

const withCurrentPage: Decorator = (Story) => (
  <>
    <Story />
    <CurrentPage />
  </>
);

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

function licenseField(dialog: Dialog) {
  const [, license] = dialog.getAllByRole("textbox");

  return license;
}

async function fillIn(dialog: Dialog, license: string) {
  await userEvent.type(dialog.getByRole("textbox", { name: /^Rotation name/ }), NAME);
  await userEvent.type(licenseField(dialog), license);
}

const meta = {
  title: "Operations/Operators/Rotations/Create rotation",
  component: RotationModal,
  decorators: [
    withCurrentPage,
    withApi({
      rotationService: { create: created },
      userService: { fetchUserByLicenseId: pilotFound },
    }),
  ],
  args: {
    operatorId: americanAirlines.id,
    onClose: fn(),
  },
  argTypes: {
    onClose: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Create rotation on an operator's Rotations tab, for Operations. A rotation is a pilot's sequence of legs, so it starts with a name and the pilot who flies it, found by their 8-character license ID. Above them, today's TMI. Creating it opens the new draft's page, where its legs are added.",
      },
    },
  },
} satisfies Meta<typeof RotationModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Creating: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations name the rotation and type Alan Doe's license ID. The dialog shows whose it is, and creating the rotation opens its page.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Create rotation");
    await expect(dialog.getByText("TMI")).toBeInTheDocument();

    await fillIn(dialog, "uk-34560");

    await waitFor(() => expect(pilotFound).toHaveBeenCalledWith("UK-34560"));
    await expect(await dialog.findByText("Alan Doe")).toBeInTheDocument();
    await expect(dialog.getByText("License: UK-34560")).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: /^Create rotation/ }));

    await waitFor(() => expect(created).toHaveBeenCalledWith(americanAirlines.id, { name: NAME, pilotId: alanDoe.id }));
    await expect(await within(canvasElement).findByText(NEW_ROTATION_PAGE)).toBeInTheDocument();
  },
};

export const CreatingWithTheKeyboard: Story = {
  parameters: {
    docs: { description: { story: "A routine confirm, so ⌘↵ (Ctrl↵ off Apple devices) creates it." } },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Create rotation");
    await fillIn(dialog, "UK-34560");
    await dialog.findByText("Alan Doe");
    await pressConfirmShortcut(canvasElement);

    await waitFor(() => expect(created).toHaveBeenCalledWith(americanAirlines.id, { name: NAME, pilotId: alanDoe.id }));
  },
};

export const UnknownLicense: Story = {
  decorators: [
    withApi({
      rotationService: { create: created },
      userService: { fetchUserByLicenseId: noSuchPilot },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "No pilot holds the license ID typed, so the field says to check it with the pilot, and the rotation can't be created without one.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Create rotation");
    await fillIn(dialog, "UK-00000");

    await expect(
      await dialog.findByText("No pilot holds this license ID. Check the ID with the pilot"),
    ).toBeInTheDocument();
    await expect(noSuchPilot).toHaveBeenCalledWith("UK-00000");

    await userEvent.click(dialog.getByRole("button", { name: /^Create rotation/ }));
    await waitFor(() => expect(dialog.getByText("Find the pilot by license ID or email")).toBeVisible());
    await expect(created).not.toHaveBeenCalled();
  },
};

export const PilotRequired: Story = {
  parameters: {
    docs: {
      description: { story: "Only the name was filled in, so the form asks for the pilot and nothing is sent." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Create rotation");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Rotation name/ }), NAME);
    await userEvent.click(dialog.getByRole("button", { name: /^Create rotation/ }));

    await waitFor(() => expect(dialog.getByText("Find the pilot by license ID or email")).toBeVisible());
    await expect(pilotFound).not.toHaveBeenCalled();
    await expect(created).not.toHaveBeenCalled();
  },
};

export const NameTooShort: Story = {
  parameters: {
    docs: { description: { story: "A two-letter name is too short to tell rotations apart, so nothing is sent." } },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Create rotation");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Rotation name/ }), "AA");
    await userEvent.type(licenseField(dialog), "UK-34560");
    await dialog.findByText("Alan Doe");
    await userEvent.click(dialog.getByRole("button", { name: /^Create rotation/ }));

    await waitFor(() => expect(dialog.getByText("Name must be at least 3 characters")).toBeVisible());
    await expect(created).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  decorators: [
    withApi({
      rotationService: { create: creationRefused },
      userService: { fetchUserByLicenseId: pilotFound },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "The API refused the rotation. A toast says why, and the dialog stays open with what was typed.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Create rotation");
    await fillIn(dialog, "UK-34560");
    await dialog.findByText("Alan Doe");
    await userEvent.click(dialog.getByRole("button", { name: /^Create rotation/ }));

    await waitFor(() =>
      expect(creationRefused).toHaveBeenCalledWith(americanAirlines.id, { name: NAME, pilotId: alanDoe.id }),
    );
    await expect(dialog.getByRole("textbox", { name: /^Rotation name/ })).toHaveValue(NAME);
    await expect(within(canvasElement).queryByText(NEW_ROTATION_PAGE)).toBeNull();
  },
};

export const NotNow: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations changed their mind: Cancel and Escape both close it without creating anything.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create rotation");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.onClose).toHaveBeenCalledTimes(2);
    await expect(created).not.toHaveBeenCalled();
  },
};
