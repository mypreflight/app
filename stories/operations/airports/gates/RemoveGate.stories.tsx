import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { RemoveGateModal } from "~/features/gate/components/RemoveGateModal";
import { frankfurtGate } from "../../../fixtures/frankfurt";
import { openedDialog } from "../../../support/modal";

const meta = {
  title: "Operations/Airports/Gates/Remove gate",
  component: RemoveGateModal,
  args: {
    gate: frankfurtGate,
    remove: fn(),
    cancel: fn(),
    isPending: false,
  },
  argTypes: {
    gate: { control: false },
    remove: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from a gate's remove button on an airport's Gates page, for Operations. Removing a gate can't be undone, so the confirm is red and never takes ⌘↵.",
      },
    },
  },
} satisfies Meta<typeof RemoveGateModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirming: Story = {
  parameters: {
    docs: { description: { story: "Operations chose to remove gate B42 and the dialog asks them to confirm." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove gate");
    await expect(dialog.getByText("B42")).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.remove).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Remove gate" }));
    await expect(args.remove).toHaveBeenCalledWith(frankfurtGate);
  },
};

export const KeepingTheGate: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without removing." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove gate");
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
    const dialog = await openedDialog(canvasElement, "Remove gate");
    await expect(dialog.getByRole("button", { name: /Remove gate/ })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
  },
};
