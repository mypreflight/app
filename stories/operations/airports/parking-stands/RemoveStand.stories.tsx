import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { RemoveParkingPositionModal } from "~/features/parking-position/components/RemoveParkingPositionModal";
import { frankfurtStand } from "../../../fixtures/frankfurt";
import { openedDialog } from "../../../support/modal";

const meta = {
  title: "Operations/Airports/Parking stands/Remove stand",
  component: RemoveParkingPositionModal,
  args: {
    parkingPosition: frankfurtStand,
    remove: fn(),
    cancel: fn(),
    isPending: false,
  },
  argTypes: {
    parkingPosition: { control: false },
    remove: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from a stand's remove button on an airport's Parking stands page, for Operations. The stand is named the way the list shows it, without spaces (B 42 reads B42). Removing a stand can't be undone, so the confirm is red and never takes ⌘↵.",
      },
    },
  },
} satisfies Meta<typeof RemoveParkingPositionModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirming: Story = {
  parameters: {
    docs: {
      description: { story: "Operations chose to remove stand B42 at Frankfurt and the dialog asks them to confirm." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove parking stand");
    await expect(dialog.getByText("B42")).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.remove).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Remove parking stand" }));
    await expect(args.remove).toHaveBeenCalledWith(frankfurtStand);
  },
};

export const KeepingTheStand: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without removing." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove parking stand");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.remove).not.toHaveBeenCalled();
  },
};

export const Removing: Story = {
  args: { isPending: true },
  parameters: {
    docs: {
      description: { story: "The API hasn't answered the removal yet, so neither button can be pressed again." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Remove parking stand");
    await expect(dialog.getByRole("button", { name: /Remove parking stand/ })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
  },
};
