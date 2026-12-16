import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { RemoveTerminalModal } from "~/features/terminal/components/RemoveTerminalModal";
import { frankfurtTerminal } from "../../../fixtures/frankfurt";
import { openedDialog } from "../../../support/modal";

const meta = {
  title: "Operations/Airports/Terminals/Remove terminal",
  component: RemoveTerminalModal,
  args: {
    terminal: frankfurtTerminal,
    remove: fn(),
    cancel: fn(),
    isPending: false,
  },
  argTypes: {
    terminal: { control: false },
    remove: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from a terminal's remove button on an airport's Terminals page, for Operations. It names the terminal by its short and full name. Removing a terminal can't be undone, so the confirm is red and never takes ⌘↵.",
      },
    },
  },
} satisfies Meta<typeof RemoveTerminalModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirming: Story = {
  parameters: {
    docs: {
      description: { story: "Operations chose to remove T1 at Frankfurt and the dialog asks them to confirm." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove terminal");
    await expect(dialog.getByText("T1")).toBeInTheDocument();
    await expect(dialog.getByText(/Terminal 1/)).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.remove).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Remove terminal" }));
    await expect(args.remove).toHaveBeenCalledWith(frankfurtTerminal);
  },
};

export const KeepingTheTerminal: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without removing." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove terminal");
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
    const dialog = await openedDialog(canvasElement, "Remove terminal");
    await expect(dialog.getByRole("button", { name: /Remove terminal/ })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
  },
};
