import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { RemoveRunwayModal } from "~/features/runway/components/RemoveRunwayModal";
import { frankfurtRunway } from "../../../fixtures/frankfurt";
import { openedDialog } from "../../../support/modal";

const meta = {
  title: "Operations/Airports/Runways/Remove runway",
  component: RemoveRunwayModal,
  args: {
    runway: frankfurtRunway,
    remove: fn(),
    cancel: fn(),
    isPending: false,
  },
  argTypes: {
    runway: { control: false },
    remove: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from the remove button beside a runway end on an airport's Runways page, for Operations. Each end is its own record, so removing 07C leaves 25C. Removing a runway can't be undone, so the confirm is red and never takes ⌘↵.",
      },
    },
  },
} satisfies Meta<typeof RemoveRunwayModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirming: Story = {
  parameters: {
    docs: {
      description: { story: "Operations chose to remove runway 07C at Frankfurt and the dialog asks them to confirm." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove runway");
    await expect(dialog.getByText("07C")).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.remove).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Remove runway" }));
    await expect(args.remove).toHaveBeenCalledWith(frankfurtRunway);
  },
};

export const KeepingTheRunway: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without removing." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove runway");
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
    const dialog = await openedDialog(canvasElement, "Remove runway");
    await expect(dialog.getByRole("button", { name: /Remove runway/ })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
  },
};
