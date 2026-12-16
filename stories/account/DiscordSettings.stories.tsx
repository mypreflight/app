import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { DiscordSettingsModal } from "~/features/auth/components/DiscordSettingsModal";
import type { DiscordMessages } from "~/features/auth/hooks/useDiscordMessages";
import { openedDialog } from "../support/modal";

const JOIN_SERVER = "Add me to the MyPreflight server";

function messages(overrides: Partial<DiscordMessages> = {}): DiscordMessages {
  return {
    settings: {
      briefingsEnabled: true,
      preliminaryLoadsheetEnabled: true,
      finalLoadsheetEnabled: true,
      delayUpdatesEnabled: true,
    },
    pending: false,
    failure: null,
    change: fn(),
    ...overrides,
  };
}

const MESSAGE_LABELS = ["Flight briefing", "Preliminary loadsheet", "Final loadsheet", "Delay updates"];

const meta = {
  title: "Account/Discord settings",
  component: DiscordSettingsModal,
  args: {
    messages: messages(),
    close: fn(),
    onContinue: fn(),
  },
  argTypes: {
    messages: { control: false },
    close: { control: false },
    onContinue: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Connect in the Discord row of the account page, for pilots whose account isn't connected to Discord yet. It
asks what MyPreflight may do with the Discord account before Continue to Discord hands over to Discord, which asks the
pilot to confirm.

- **Direct messages.** One switch per message: the flight briefing at check-in, the preliminary and final loadsheets,
  and delay updates. Each saves as it is flipped, and each can be expanded to show the message as it would arrive.
- **Joining the server.** Off unless the pilot turns it on. With it on, connecting also adds them to the MyPreflight
  server, which a direct message needs; without it they join themselves.
`,
      },
    },
  },
} satisfies Meta<typeof DiscordSettingsModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ConnectingWithoutJoining: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot connects Discord with every message on and the server switch left off, so Discord is asked only to link the account.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Discord settings");
    await expect(
      dialog.getByText("Choose what MyPreflight may do with your Discord account before you connect it."),
    ).toBeInTheDocument();
    await expect(dialog.getByText("Discord will ask you to confirm.")).toBeInTheDocument();
    for (const label of MESSAGE_LABELS) {
      await expect(dialog.getByRole("switch", { name: label })).toBeChecked();
    }
    await expect(dialog.getByRole("switch", { name: JOIN_SERVER })).not.toBeChecked();

    await userEvent.click(dialog.getByRole("button", { name: /^Continue to Discord/ }));

    await expect(args.onContinue).toHaveBeenCalledWith(false);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const JoiningTheServer: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot turns on joining the server, so connecting also adds them to it. Continue is a routine confirm and takes ⌘↵.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Discord settings");
    await userEvent.click(dialog.getByRole("switch", { name: JOIN_SERVER }));
    await expect(dialog.getByRole("switch", { name: JOIN_SERVER })).toBeChecked();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(args.onContinue).toHaveBeenCalledWith(true);
  },
};

export const ChoosingMessages: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot turns delay updates off before connecting. The choice is saved straight away, without waiting for Continue.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Discord settings");
    await userEvent.click(dialog.getByRole("switch", { name: "Delay updates" }));

    await expect(args.messages.change).toHaveBeenCalledWith(["delayUpdatesEnabled"], false);
    await expect(args.onContinue).not.toHaveBeenCalled();
  },
};

export const PreviewingAMessage: Story = {
  parameters: {
    docs: {
      description: {
        story: "Expanding the flight briefing shows the direct message the pilot would get at check-in.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Discord settings");
    const expand = dialog.getByRole("button", { name: "Show the Flight briefing message" });
    await expect(expand).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(expand);

    await expect(dialog.getByRole("button", { name: "Hide the Flight briefing message" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(
      dialog.getByRole("img", { name: /^Screenshot of a Discord direct message from MyPreflight: the briefing/ }),
    ).toBeInTheDocument();
  },
};

export const LoadingMessageSettings: Story = {
  args: { messages: messages({ settings: null }) },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot's message settings haven't loaded, so the message switches are off and can't be flipped. Connecting still works.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Discord settings");
    for (const label of MESSAGE_LABELS) {
      await expect(dialog.getByRole("switch", { name: label })).toBeDisabled();
    }
    await expect(dialog.getByRole("switch", { name: JOIN_SERVER })).toBeEnabled();

    await userEvent.click(dialog.getByRole("button", { name: /^Continue to Discord/ }));
    await expect(args.onContinue).toHaveBeenCalledWith(false);
  },
};

export const SavingAChoice: Story = {
  args: { messages: messages({ pending: true }) },
  parameters: {
    docs: {
      description: {
        story: "A message choice is being saved, so no message switch can be flipped until it is.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Discord settings");
    for (const label of MESSAGE_LABELS) {
      await expect(dialog.getByRole("switch", { name: label })).toBeDisabled();
    }

    await userEvent.click(dialog.getByRole("switch", { name: "Final loadsheet" }));
    await expect(args.messages.change).not.toHaveBeenCalled();
  },
};

export const ChoiceNotSaved: Story = {
  args: {
    messages: messages({
      settings: {
        briefingsEnabled: true,
        preliminaryLoadsheetEnabled: false,
        finalLoadsheetEnabled: true,
        delayUpdatesEnabled: true,
      },
      failure: "That choice couldn’t be saved. Try again in a moment.",
    }),
  },
  parameters: {
    docs: {
      description: {
        story:
          "Turning the preliminary loadsheet on didn't save, so its switch is back off and the dialog says so above the list.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Discord settings");
    await expect(dialog.getByRole("alert")).toHaveTextContent("That choice couldn’t be saved. Try again in a moment.");
    await expect(dialog.getByRole("switch", { name: "Preliminary loadsheet" })).not.toBeChecked();
    await expect(dialog.getByRole("switch", { name: "Preliminary loadsheet" })).toBeEnabled();
  },
};

export const NotConnecting: Story = {
  parameters: {
    docs: {
      description: { story: "Cancel and Escape both close it without going to Discord." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Discord settings");
    await userEvent.click(dialog.getByRole("switch", { name: JOIN_SERVER }));
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.onContinue).not.toHaveBeenCalled();
  },
};
